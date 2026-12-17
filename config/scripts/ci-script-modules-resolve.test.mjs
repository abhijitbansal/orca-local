import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const ROOT = resolve(import.meta.dirname, '../..')
const LOCAL_IMPORT = /^\s*(?:import|export)\b[^'"();]*?(?:from\s*)?['"](\.{1,2}\/[^'"]+)['"]/gm

function workflowFiles(dir) {
  return readdirSync(join(ROOT, dir), { recursive: true })
    .filter((name) => /\.ya?ml$/.test(name))
    .map((name) => join(ROOT, dir, name))
}

function scriptsNamedByCi() {
  const scripts = new Set()
  for (const file of [...workflowFiles('.github/workflows'), ...workflowFiles('.github/actions')]) {
    for (const [script] of readFileSync(file, 'utf8').matchAll(/config\/scripts\/[\w./-]+\.mjs/g)) {
      scripts.add(join(ROOT, script))
    }
  }
  return scripts
}

function missingModules(entries) {
  const missing = new Set()
  const seen = new Set()
  const pending = [...entries].map((file) => ({ file, importer: 'CI workflow' }))
  while (pending.length > 0) {
    const { file, importer } = pending.pop()
    if (!existsSync(file)) {
      missing.add(`${importer} -> ${relative(ROOT, file)}`)
      continue
    }
    if (seen.has(file) || !file.endsWith('.mjs')) {
      continue
    }
    seen.add(file)
    for (const [, specifier] of readFileSync(file, 'utf8').matchAll(LOCAL_IMPORT)) {
      pending.push({ file: join(dirname(file), specifier), importer: relative(ROOT, file) })
    }
  }
  return [...missing].sort()
}

describe('scripts CI runs', () => {
  // A sync that deletes a script only some workflow runs passes every PR check.
  it('resolve every local module they import', () => {
    const entries = scriptsNamedByCi()
    expect(entries.size).toBeGreaterThan(10)
    expect(missingModules(entries)).toEqual([])
  })

  it('reference only package scripts and local actions that exist', () => {
    const scripts = new Set(
      Object.keys(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts)
    )
    const problems = []
    for (const file of [
      ...workflowFiles('.github/workflows'),
      ...workflowFiles('.github/actions')
    ]) {
      const text = readFileSync(file, 'utf8')
      for (const [, name] of text.matchAll(/^\s*(?:run:\s*|- run:\s*)?pnpm run ([a-z][\w:-]*)/gm)) {
        if (!scripts.has(name)) {
          problems.push(`${relative(ROOT, file)} -> pnpm run ${name}`)
        }
      }
      for (const [, action] of text.matchAll(
        /uses:\s*\.\/(\.github\/(?:actions|workflows)\/[\w./-]+)/g
      )) {
        const target = action.startsWith('.github/actions/') ? join(action, 'action.yml') : action
        if (!existsSync(join(ROOT, target))) {
          problems.push(`${relative(ROOT, file)} -> ${action}`)
        }
      }
    }
    expect(problems.sort()).toEqual([])
  })
})

describe('Linux runner pins', () => {
  // ubuntu-latest is 26.04: node-pty's glibc symbols and the shell tests' prompt markers break there.
  function workflow(name) {
    return parse(readFileSync(join(ROOT, '.github/workflows', name), 'utf8'))
  }

  it('keeps the PR package job on ubuntu-24.04', () => {
    expect(workflow('pr.yml').jobs.package['runs-on']).toBe('ubuntu-24.04')
  })

  it('keeps both node-next-compat Linux jobs on ubuntu-24.04', () => {
    const { jobs } = workflow('node-next-compat.yml')
    expect(jobs.test_native_cache['runs-on']).toBe('ubuntu-24.04')
    expect(jobs.test.with.runner).toBe('ubuntu-24.04')
  })

  it('runs the local-only contract check as its own PR static-analysis step', () => {
    const steps = workflow('pr.yml').jobs.static_analysis.steps
    expect(steps.some((step) => step.run === 'pnpm run check:local-only')).toBe(true)
  })
})
