#!/usr/bin/env node
// Local-only fork gate: fails when cloud egress, cloud SDKs, publish/deep-link config, or wildcard binds reappear (e.g. after an upstream merge).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { isDirectInvocation } from './tool-invocation/script-entry-detection.mjs'

export const FORBIDDEN_HOSTS = [
  'onorca.dev',
  '//orca.dev',
  '.orca.dev',
  'posthog.com',
  'api.github.com',
  'uploads.github.com',
  'github.com/stablyai/orca',
  'gitlab.com/api',
  'api.bitbucket.org',
  'dev.azure.com',
  'atlassian.net',
  'api.linear.app',
  'api.anthropic.com',
  'console.anthropic.com',
  'chatgpt.com/backend-api',
  'api.openai.com',
  'nodejs.org/dist',
  'googleapis.com',
  'accounts.google.com',
  'slack.com/api',
  'api.telegram.org',
  'open.larksuite.com',
  'open.feishu.cn',
  'composio.dev',
  'api.atlassian.com',
  'api.githubcopilot.com',
  'api.groq.com',
  'api.deepseek.com',
  'api.kimi.com',
  'registry.npmjs.org',
  'npmmirror.com',
  'raw.githubusercontent.com',
  'google.com/s2/favicons',
  'gstatic.com/faviconV2',
  'icons.duckduckgo.com'
]
// Entries ending in '/' or '-' are prefixes; every other entry matches the bare name or a subpath.
export const FORBIDDEN_MODULES = [
  'posthog-node',
  'posthog-js',
  'electron-updater',
  '@octokit/',
  '@sentry/',
  'ssh2',
  'ssh2-',
  'tweetnacl',
  '@linear/sdk',
  '@slack/',
  '@composio/',
  '@larksuiteoapi/',
  'googleapis'
]
export function isForbiddenModule(name) {
  return FORBIDDEN_MODULES.some((m) =>
    m.endsWith('/') || m.endsWith('-') ? name.startsWith(m) : name === m || name.startsWith(`${m}/`)
  )
}
const SCANNED_ROOTS = ['src']
const SCANNED_EXTENSIONS = /\.(?:ts|tsx|mts|cts|js|mjs|cjs)$/
const SKIPPED_FILE = /(?:\.(?:test|spec)\.[cm]?[jt]sx?|-test-harness\.tsx?)$/
const SKIPPED_DIRS = new Set([
  'node_modules',
  'out',
  'dist',
  'build',
  '__fixtures__',
  '__mocks__',
  '__tests__',
  '.git'
])
// Bind contexts only: '::' alone is a common id separator in this codebase.
const WILDCARD_BIND =
  /(?:\b(?:host|hostname|bindHost|address)\s*[:=]\s*|\.(?:listen|bind)\([^)]*,\s*)['"](?:0\.0\.0\.0|::)['"]/
// Hosts can be assembled at runtime, so any new connecting file must be vetted by hand, whatever it names.
const NETWORK_CALL =
  /(?<![\w.$#])(?:(?:globalThis|window|self)\.)?fetch\s*\(|\bnet\.(?:fetch|request|connect|createConnection)\s*\(|\bhttps?\.(?:request|get)\s*\(|\btls\.connect\s*\(|(?<![\w.])createConnection\s*\(|\bnew\s+(?:WebSocket|EventSource|XMLHttpRequest)\s*\(|\.listen\s*\(|['"]undici['"]|\b\w*[sS]ession\.fetch\s*\(|(?:=|\?\?|:)\s*(?:globalThis\.)?fetch\s*(?:$|[,;)}])/
// Modules that connect on behalf of their importer, including the hosted-Git CLIs.
const CONNECTING_WRAPPER =
  /(?:^|\/)(?:(?:electron-)?http-client|main-session-fetch|node-env-proxy-(?:fetch|request|agent-pool)|websocket-proxy-route|electron-manual-redirect-fetch|(?:gh|glab)-exec-file|orca-star)$/
// Loading one of these is reason enough to vet a file; node:http and node:net are common for types
// and servers, so there only the names that open a connection count.
const CONNECTING_MODULE = /^(?:node:)?(?:https|http2|tls|dgram)$/
// Every MCP SDK client module can dial a server (transports, auth, middleware); only the client
// class and the stdio transport, which spawns a process, are exempt.
const MCP_CLIENT_TRANSPORT = /^@modelcontextprotocol\/sdk\/client\/(?!(?:index|stdio)(?:\.js)?$)/
const CONNECTING_IMPORT =
  /\bimport\s+(?!type\b)(?:\w+\s*,\s*)?\{[^}]*\b(?:request|get|connect|createConnection)\b[^}]*\}\s*from\s*['"](?:node:)?(?:http|net)['"]/g
const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*)/
const FIXTURE_FILE = /fixtures?\.[cm]?tsx?$/
// Covers `from 'x'`, a side-effect `import 'x'`, and `import(...)`/`require(...)` with any quote or a template string.
const MODULE_SPECIFIER = /(?:from\s*|\bimport\s*\(\s*|\bimport\s+|require\(\s*)['"`]([^'"`]+)['"`]/g
// `import type … from 'x'` is erased by TypeScript and loads nothing at runtime. The specifier
// clause is matched exactly (`* as x`, an identifier, or one brace block) so a multi-line type
// import is recognised without letting the match run into a later value import.
const TYPE_ONLY_IMPORT =
  /\b(?:import|export)\s+type\s+(?:\*\s+as\s+\w+|\w+|\{[^}]*\})\s*from\s*['"]([^'"]+)['"]/g

function typeOnlyImportKeys(text) {
  const keys = new Set()
  for (const match of text.matchAll(TYPE_ONLY_IMPORT)) {
    const line = text.slice(0, match.index + match[0].length).split('\n').length
    keys.add(`${line}:${match[1]}`)
  }
  return keys
}

function connectingImportLines(text) {
  return new Set(
    [...text.matchAll(CONNECTING_IMPORT)].map(
      (match) => text.slice(0, match.index).split('\n').length
    )
  )
}

function collect(dir, found) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return found
  }
  for (const entry of entries) {
    if (SKIPPED_DIRS.has(entry.name)) {
      continue
    }
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collect(full, found)
    } else if (SCANNED_EXTENSIONS.test(entry.name) && !SKIPPED_FILE.test(entry.name)) {
      found.push(full)
    }
  }
  return found
}

function scanSource(rootDir, file) {
  const rel = path.relative(rootDir, file).split(path.sep).join('/')
  const violations = []
  const source = readFileSync(file, 'utf8')
  const typeOnly = typeOnlyImportKeys(source)
  const isFixture = FIXTURE_FILE.test(rel)
  const connectingImports = connectingImportLines(source)
  source.split('\n').forEach((text, index) => {
    const line = index + 1
    for (const host of FORBIDDEN_HOSTS) {
      if (text.includes(host)) {
        violations.push({ file: rel, line, rule: 'forbidden-host', match: host })
      }
    }
    for (const [, specifier] of text.matchAll(MODULE_SPECIFIER)) {
      if (typeOnly.has(`${line}:${specifier}`)) {
        continue
      }
      if (isForbiddenModule(specifier)) {
        violations.push({ file: rel, line, rule: 'forbidden-import', match: specifier })
      }
      if (
        !isFixture &&
        (CONNECTING_MODULE.test(specifier) ||
          CONNECTING_WRAPPER.test(specifier) ||
          MCP_CLIENT_TRANSPORT.test(specifier))
      ) {
        violations.push({ file: rel, line, rule: 'network-call', match: specifier })
      }
    }
    const call = isFixture || COMMENT_LINE.test(text) ? null : NETWORK_CALL.exec(text)
    if (call) {
      violations.push({ file: rel, line, rule: 'network-call', match: call[0] })
    }
    if (!isFixture && connectingImports.has(line)) {
      violations.push({ file: rel, line, rule: 'network-call', match: 'connecting import' })
    }
    const wildcard = WILDCARD_BIND.exec(text)
    if (wildcard) {
      violations.push({ file: rel, line, rule: 'wildcard-bind', match: wildcard[0] })
    }
  })
  return violations
}

function scanPackage(rootDir) {
  const pkg = JSON.parse(readFileSync(path.join(rootDir, 'package.json'), 'utf8'))
  const names = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
    ...pkg.optionalDependencies
  })
  return names
    .filter((name) => isForbiddenModule(name))
    .map((name) => ({ file: 'package.json', line: 0, rule: 'forbidden-dependency', match: name }))
}

function scanBuilders(rootDir) {
  return readdirSync(path.join(rootDir, 'config'))
    .filter((name) => /^electron-builder.*\.config\.cjs$/.test(name))
    .flatMap((name) => scanBuilder(rootDir, `config/${name}`))
}

function scanBuilder(rootDir, rel) {
  const violations = []
  readFileSync(path.join(rootDir, rel), 'utf8')
    .split('\n')
    .forEach((text, index) => {
      if (/^\s*publish\s*:(?!\s*null\b)/.test(text)) {
        violations.push({ file: rel, line: index + 1, rule: 'builder-publish', match: 'publish' })
      }
      if (/^\s*protocols\s*:/.test(text)) {
        violations.push({
          file: rel,
          line: index + 1,
          rule: 'builder-protocols',
          match: 'protocols'
        })
      }
    })
  return violations
}

export function readAllowlist(rootDir) {
  let text = ''
  try {
    text = readFileSync(path.join(rootDir, 'config/local-only-allowlist.txt'), 'utf8')
  } catch {
    return new Set()
  }
  return new Set(
    text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
  )
}

export function findStaleAllowlistRows({ rootDir, allowlist }) {
  return [...allowlist].filter((row) => !existsSync(path.join(rootDir, row.split(':')[0])))
}

export function scanLocalOnly({ rootDir, allowlist }) {
  const sources = SCANNED_ROOTS.flatMap((root) => collect(path.join(rootDir, root), []))
  return [
    ...sources.flatMap((file) => scanSource(rootDir, file)),
    ...scanPackage(rootDir),
    ...scanBuilders(rootDir)
  ].filter(
    (v) => !allowlist.has(`${v.file}:${v.rule}`) && !allowlist.has(`${v.file}:${v.rule}:${v.match}`)
  )
}

export function main(rootDir = process.cwd()) {
  const allowlist = readAllowlist(rootDir)
  const violations = scanLocalOnly({ rootDir, allowlist })
  const staleRows = findStaleAllowlistRows({ rootDir, allowlist })
  for (const row of staleRows) {
    console.error(`${row} [stale-allowlist-row] file does not exist`)
  }
  for (const v of violations) {
    console.error(`${v.file}:${v.line} [${v.rule}] ${v.match}`)
  }
  const total = violations.length + staleRows.length
  if (total > 0) {
    console.error(
      `\ncheck-local-only: ${total} violation(s). See docs/reference/local-only-upstream-sync.md.`
    )
    process.exitCode = 1
  } else {
    console.log('check-local-only: clean')
  }
}

if (isDirectInvocation(import.meta.url, process.argv[1])) {
  main()
}
