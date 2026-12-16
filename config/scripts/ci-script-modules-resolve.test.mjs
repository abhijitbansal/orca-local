import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEDICATED_E2E_SPECS, isDedicatedE2eSpec } from './ci-e2e-job-selection.mjs'

const ROOT = resolve(import.meta.dirname, '../..')
const LOCAL_IMPORT = /^\s*(?:import|export)\b[^'"]*?(?:from\s*)?['"](\.{1,2}\/[^'"]+)['"]/gm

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

  // PR CI lists its checks one by one, so being part of `pnpm lint` does not run the guard there.
  it('enforce the local-only contract on every pull request', () => {
    const steps = readFileSync(join(ROOT, '.github/workflows/pr.yml'), 'utf8')
    expect(steps).toMatch(/^ {8}run: pnpm run check:local-only$/m)
  })

  it('keep specs with their own job out of the general E2E shards', () => {
    for (const spec of DEDICATED_E2E_SPECS) {
      expect(existsSync(join(ROOT, spec)), spec).toBe(true)
      expect(isDedicatedE2eSpec(spec)).toBe(true)
    }
    expect(isDedicatedE2eSpec('tests/e2e/browser-tab.spec.ts')).toBe(false)
  })
})
