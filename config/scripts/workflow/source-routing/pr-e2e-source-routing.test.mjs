import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PR_E2E_SOURCE_ROUTES, selectPrE2eSpecs } from './pr-e2e-source-routing.mjs'

const REPO_ROOT = resolve(import.meta.dirname, '../../../..')

describe('pr-e2e-source-routing', () => {
  it('routes every layout-owner spec and names only existing specs', () => {
    const routedSpecs = new Set(PR_E2E_SOURCE_ROUTES.flatMap((route) => route.specs))
    for (const spec of routedSpecs) {
      expect(existsSync(resolve(REPO_ROOT, spec)), `missing routed spec ${spec}`).toBe(true)
    }

    const layoutSpecs = readdirSync(resolve(REPO_ROOT, 'tests/layout-owner-e2e'))
      .filter((name) => name.endsWith('.spec.ts'))
      .map((name) => `tests/layout-owner-e2e/${name}`)
      .sort()
    for (const spec of layoutSpecs) {
      expect(routedSpecs.has(spec), `unrouted layout-owner spec ${spec}`).toBe(true)
    }
  })

  it('routes pure pty changes to the new-terminal first-keys spec only', () => {
    const changed = ['src/main/pty/shell-startup/build-mode-env.ts']
    expect(existsSync(resolve(REPO_ROOT, changed[0]))).toBe(true)
    expect(selectPrE2eSpecs(changed)).toEqual([
      'tests/layout-owner-e2e/local-new-terminal-first-keys.spec.ts'
    ])
  })

  it('excludes unit-only test fixtures and tests from every E2E route', () => {
    const unitOnly = [
      'src/shared/workspace-layout/persistence/workspace-layout-profile.test-fixture.ts',
      'src/main/runtime/window-ownership/window-ownership.test.ts',
      'src/main/persistence/terminal-topology/testing/terminal-leaf-move-fixture.ts'
    ]
    for (const file of unitOnly) {
      expect(existsSync(resolve(REPO_ROOT, file)), `missing fixture ${file}`).toBe(true)
      expect(selectPrE2eSpecs([file]), `unit-only file ${file} selected E2E specs`).toEqual([])
    }
  })

  it('routes local window-ownership, RPC boundaries, and golden helpers only to golden-multi-window', () => {
    const ownershipPaths = [
      'src/main/runtime/window-ownership/window-ownership.ts',
      'src/main/runtime/rpc/methods/window-ownership/window-ownership.ts',
      'src/shared/rpc-contract/window-ownership/window-ownership-params.ts',
      'tests/e2e/golden-journeys/multi-window/multi-window-golden-assertions.ts'
    ]
    for (const file of ownershipPaths) {
      expect(existsSync(resolve(REPO_ROOT, file)), `missing ownership file ${file}`).toBe(true)
      expect(selectPrE2eSpecs([file])).toEqual([
        'tests/e2e/golden-journeys/golden-multi-window.spec.ts'
      ])
    }
  })
})
