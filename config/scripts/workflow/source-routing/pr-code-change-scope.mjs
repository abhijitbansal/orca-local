import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { XTERM_PREFIXES } from './pr-xterm-patch-prefixes.mjs'
import { prAddsPackageImport } from './pr-added-package-imports.mjs'
import {
  isWindowsBoundaryPath,
  LINUX_PACKAGE_PREFIXES,
  WINDOWS_PACKAGE_PREFIXES
} from './pr-package-test-paths.mjs'

const DOCS_ONLY_FILES = new Set([
  'README.md',
  'LICENSE',
  'AGENTS.md',
  'CLAUDE.md',
  'Agents.md',
  'Claude.md',
  '.github/CONTRIBUTING.md',
  '.github/pull_request_template.md',
  '.github/CODEOWNERS'
])

const DOCS_ONLY_PREFIXES = ['docs/', '.github/ISSUE_TEMPLATE/']

export const PR_CHECK_JOBS = [
  'static_analysis',
  'typecheck',
  'git_compatibility',
  'codex_index_heal_contract',
  'xterm_patch_sync',
  'shell_contracts',
  'test',
  'package',
  'package_windows',
  'package_windows_tests'
]

const ALWAYS_ON_CODE_JOBS = new Set(['static_analysis', 'typecheck', 'test'])

const GLOBAL_FORCE_PREFIXES = [
  '.github/workflows/pr.yml',
  '.github/actions/install-node-dependencies/',
  'config/scripts/workflow/source-routing/pr-code-change-scope',
  'config/scripts/workflow/source-routing/pr-xterm-patch-prefixes.mjs',
  'config/scripts/workflow/source-routing/pr-added-package-imports',
  'config/scripts/workflow/source-routing/pr-package-test-paths'
]

const GLOBAL_FORCE_FILES = new Set(['package.json', 'pnpm-lock.yaml'])

const GIT_COMPAT_PREFIXES = [
  '.github/actions/prepare-git-compatibility/',
  'src/shared/git/',
  'src/shared/file-search/text-search',
  'src/shared/worktree/base-refs/local-base-branch-fast-forward',
  'src/shared/worktree/hosted-review/review-head-tracking-ref',
  'src/main/git/'
]

// Why narrow: the contract pins Codex's read-repair, so it runs when the heal that
// depends on it, its app-server transport, or the contract itself changes. The same
// job pins --no-daemon for Orca's codex shell wrapper and the project-trust key.
const CODEX_INDEX_HEAL_CONTRACT_PREFIXES = [
  'src/main/agent-launch/trust/',
  'src/main/codex/trust/',
  'src/main/codex/history/',
  'src/main/codex/app-server/',
  'src/main/codex-cli/',
  'src/main/pty/shell-startup/codex-no-daemon-binary-contract',
  'src/main/pty/shell-startup/codex-shell-launch-preflight',
  'src/main/sqlite/sync-database',
  'src/shared/shell/launch/agents/codex-shell-function',
  'src/shared/shell/launch/windows-batch-spawn',
  'src/shared/shell/command-resolution/node-cli-command-resolution'
]

const SHELL_PREFIXES = [
  'src/main/daemon/shell-readiness/',
  'src/main/daemon/pty-subprocess/node-pty-fd-leak',
  'src/main/providers/local-pty/',
  'src/main/providers/__tests__/shell-ready-framework-example',
  'src/main/pty/',
  'src/main/runtime/structured-session-',
  'src/shared/shell/',
  'src/shared/terminal/pty/ingress/',
  'src/shared/agent-launch/startup/startup-shell-portability',
  'config/patches/node-pty@',
  'config/scripts/native-build/node-addons/ensure-native-runtime',
  'config/scripts/native-build/node-addons/node-pty-job-ownership'
]

const NATIVE_CACHE_FILES = new Set([
  'package.json',
  'pnpm-lock.yaml',
  '.github/actions/install-node-dependencies/action.yml',
  'pnpm-workspace.yaml',
  '.npmrc',
  'config/pnpmfile.cjs',
  'config/scripts/native-build/node-addons/ensure-native-runtime.mjs',
  'config/scripts/native-build/windows/initialize-windows-native-toolchain.mjs',
  'config/scripts/native-build/windows/capture-windows-native-environment.cmd',
  'config/scripts/native-build/node-addons/rebuild-native-deps.mjs',
  'config/scripts/native-build/node-addons/node-pty-job-ownership.cjs',
  'config/scripts/native-build/windows/windows-pe-machine.cjs',
  'config/scripts/native-build/windows/windows-process-tree-gyp-rebuild.mjs',
  'config/scripts/native-build/windows/windows-process-tree-creation-time.cjs',
  'config/scripts/native-build/windows/windows-registry-contract.cjs',
  'config/scripts/electron-installation/platform-layout/install-electron-package-binary.mjs',
  'config/scripts/electron-installation/platform-layout/electron-platform-path.mjs',
  'config/scripts/artifact-storage/reflink-copy/space-sharing-copy.mjs',
  'config/scripts/native-build/node-addons/native-dependency-lock-digest.mjs',
  'config/scripts/native-build/windows/msbuild-file-tracking.mjs'
])

const NATIVE_CACHE_PREFIXES = [
  'config/scripts/native-build/node-addons/native-build-entry',
  'config/scripts/native-build/node-addons/shared-',
  'config/patches/node-pty@',
  'config/patches/@vscode__windows-process-tree',
  // The vendored addons' sources: build/ and bin/ beside them are ignored, so nothing else lands here.
  'native/windows-notifications/',
  'native/windows-registry/',
  'native/windows-security/'
]

const STATIC_ANALYSIS_AUDIT_SCRIPTS = [
  'lint:js-plugins',
  'audit:code-quality:native',
  'audit:code-quality:type-aware'
]

// oxlint positional args name lint trees; --config consumes one value, other listed flags none.
function oxlintScanRoots(command) {
  const roots = []
  for (const segment of command.split('&&')) {
    const tokens = segment.trim().split(/\s+/).filter(Boolean)
    if (tokens[0] !== 'oxlint') {
      continue
    }
    for (let index = 1; index < tokens.length; index += 1) {
      if (tokens[index] === '--config') {
        index += 1
      } else if (!tokens[index].startsWith('-')) {
        roots.push(tokens[index])
      }
    }
  }
  return roots
}

// Derive lint trees from command argv so a second hand-kept list cannot let violations bypass the audits.
function readStaticAnalysisScanRoots() {
  const manifest = join(import.meta.dirname, '../../../../package.json')
  const { scripts = {} } = JSON.parse(readFileSync(manifest, 'utf8'))
  return [
    ...new Set(
      STATIC_ANALYSIS_AUDIT_SCRIPTS.flatMap((name) => oxlintScanRoots(scripts[name] ?? ''))
    )
  ]
}

export const STATIC_ANALYSIS_SCAN_ROOTS = readStaticAnalysisScanRoots()

const STATIC_ANALYSIS_SCAN_PREFIXES = STATIC_ANALYSIS_SCAN_ROOTS.map((root) => `${root}/`)

// Over-inclusive on purpose: a type oxfmt skips only costs this PR a static run.
const FORMAT_CHECKED_EXTENSION =
  /\.(?:[cm]?[jt]sx?|json[c5]?|css|less|scss|md|mdx|ya?ml|vue|html|graphql|gql|toml)$/i

function readFormatIgnoredPrefixes() {
  let config
  try {
    config = JSON.parse(
      readFileSync(join(import.meta.dirname, '../../../../.oxfmtrc.json'), 'utf8')
    )
  } catch {
    // Fail closed: with no ignores known, every formatted type keeps the gate.
    return []
  }
  return (config.ignorePatterns ?? [])
    .filter((pattern) => pattern.endsWith('/**'))
    .map((pattern) => pattern.slice(0, -2))
}

const FORMAT_IGNORED_PREFIXES = readFormatIgnoredPrefixes()

export function isDocsOnlyPath(file) {
  return (
    DOCS_ONLY_FILES.has(file) ||
    DOCS_ONLY_PREFIXES.some((prefix) => file.startsWith(prefix)) ||
    /^README\.[^/]+\.md$/.test(file)
  )
}

export function shouldRunPrChecks(changedFiles) {
  // Empty diff likely signals detector failure; fail closed and retain expensive jobs.
  if (changedFiles.length === 0) {
    return true
  }
  return changedFiles.some((file) => !isDocsOnlyPath(file))
}

export const DAEMON_INIT_TEST_SUPPORT =
  'src/main/daemon/providers/lifecycle/testing/daemon-init-dependency-mocks.ts'

const DAEMON_INIT_TEST_SCOPE = new Set([DAEMON_INIT_TEST_SUPPORT])

export function isDaemonInitTestSupportChange(files, modifiedOnly = false) {
  return (
    modifiedOnly &&
    files.includes(DAEMON_INIT_TEST_SUPPORT) &&
    new Set(files).size === files.length &&
    files.every((file) => DAEMON_INIT_TEST_SCOPE.has(file))
  )
}

export function classifyPrJobs(
  changedFiles,
  { allowDaemonInitTestSupport = false, addedPackageImport = false } = {}
) {
  const emptyDiff = changedFiles.length === 0
  const shouldRun = shouldRunPrChecks(changedFiles)
  const forceAll = emptyDiff || changedFiles.some(isGlobalForcePath)
  const bundleFiles = isDaemonInitTestSupportChange(changedFiles, allowDaemonInitTestSupport)
    ? changedFiles.filter((file) => file !== DAEMON_INIT_TEST_SUPPORT)
    : changedFiles
  const jobs = Object.fromEntries(
    PR_CHECK_JOBS.map((job) => [
      job,
      shouldRun &&
        (forceAll ||
          ALWAYS_ON_CODE_JOBS.has(job) ||
          (addedPackageImport && ['package', 'package_windows'].includes(job)) ||
          jobDetector(job)(
            ['package', 'package_windows'].includes(job) ? bundleFiles : changedFiles
          ))
    ])
  )
  // Keep repo-wide audits outside should_run: a formatted or linted tree can change in a docs-shaped diff.
  jobs.static_analysis =
    jobs.static_analysis ||
    changedFiles.some((file) => isStaticAnalysisScannedPath(file) || isFormatCheckedPath(file))
  return {
    should_run: shouldRun,
    native_cache_changed: shouldRun && (emptyDiff || changedFiles.some(isNativeCacheInputPath)),
    ...jobs
  }
}

function jobDetector(job) {
  switch (job) {
    case 'git_compatibility':
      return (files) => files.some((file) => matchesPrefix(file, GIT_COMPAT_PREFIXES))
    case 'codex_index_heal_contract':
      return (files) =>
        files.some((file) => matchesPrefix(file, CODEX_INDEX_HEAL_CONTRACT_PREFIXES))
    case 'shell_contracts':
      return (files) => files.some((file) => matchesPrefix(file, SHELL_PREFIXES))
    case 'xterm_patch_sync':
      return (files) => files.some((file) => matchesPrefix(file, XTERM_PREFIXES))
    case 'package':
      return (files) => files.some((file) => isPackageInput(file, LINUX_PACKAGE_PREFIXES))
    case 'package_windows':
      return (files) => files.some((file) => isPackageInput(file, WINDOWS_PACKAGE_PREFIXES))
    case 'package_windows_tests':
      return (files) => files.some(isWindowsBoundaryPath)
    default:
      return () => true
  }
}

function isPackageInput(file, prefixes) {
  return !isTestFile(file) && matchesPrefix(file, prefixes)
}

// Fixtures, harnesses, and test-support modules consumed only by unit tests or component galleries.
const UNIT_TEST_SUPPORT_RE =
  /(?:^|\/)(?:test-support\/|testing\/[^/]+-fixtures?\.[cm]?[jt]sx?$|[^/]+[.-](?:test-fixtures?|test-fixture-contract|test-harness|test-helpers?|test-support|test-utils)\.[cm]?[jt]sx?$|[^/]+\.fixture\.[cm]?[jt]sx?$)/

export function isUnitTestSupportSource(file) {
  return UNIT_TEST_SUPPORT_RE.test(file)
}

export function isTestFile(file) {
  return (
    isUnitTestSupportSource(file) ||
    /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(file) ||
    file.includes('/__tests__/')
  )
}

function isStaticAnalysisScannedPath(file) {
  // Fail closed: roots we failed to parse must keep the gate, not silently drop it.
  return (
    STATIC_ANALYSIS_SCAN_PREFIXES.length === 0 || matchesPrefix(file, STATIC_ANALYSIS_SCAN_PREFIXES)
  )
}

function isFormatCheckedPath(file) {
  return FORMAT_CHECKED_EXTENSION.test(file) && !matchesPrefix(file, FORMAT_IGNORED_PREFIXES)
}

function isNativeCacheInputPath(file) {
  return NATIVE_CACHE_FILES.has(file) || matchesPrefix(file, NATIVE_CACHE_PREFIXES)
}

function isGlobalForcePath(file) {
  return (
    GLOBAL_FORCE_FILES.has(file) ||
    (matchesPrefix(file, GLOBAL_FORCE_PREFIXES) &&
      !(file.startsWith('config/scripts/') && isTestFile(file)))
  )
}

function matchesPrefix(file, prefixes) {
  return prefixes.some((prefix) => file === prefix || file.startsWith(prefix))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Stream stdin: readFileSync(0) can throw EAGAIN beyond the 64KB pipe buffer on stale-base diffs.
  let input = ''
  process.stdin.setEncoding('utf8')
  for await (const chunk of process.stdin) {
    input += chunk
  }
  const diffBaseIndex = process.argv.indexOf('--diff-base')
  const diffBase = diffBaseIndex === -1 ? null : process.argv[diffBaseIndex + 1]
  const classification = classifyPrJobs(input.split(/\r?\n/).filter(Boolean), {
    allowDaemonInitTestSupport: process.argv.includes('--daemon-init-test-support'),
    addedPackageImport: diffBase !== null && prAddsPackageImport(diffBase, isTestFile)
  })
  for (const [name, value] of Object.entries(classification)) {
    process.stdout.write(`${name}=${value ? 'true' : 'false'}\n`)
  }
}
