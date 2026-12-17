// Removed SSH and remote-runtime hosts must be refused, never served from this computer instead.
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: { getPath: vi.fn(() => '/tmp'), isPackaged: false }
}))

import { runAutomationPrecheck } from './automations/dispatch/precheck-runner'
import { resolveBrowserNetworkExecutionRoute } from './browser/network/execution-routes/browser-network-execution-route-dispatch'
import { resolveOwnedPathTarget } from './ipc/shell/shell-owned-path-target'

let cwd = ''

beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), 'orca-removed-host-'))
})

afterEach(() => {
  rmSync(cwd, { recursive: true, force: true })
})

function writeMarkerCommand(marker: string): string {
  const script = `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'x')`
  return `${JSON.stringify(process.execPath)} -e ${JSON.stringify(script)}`
}

it('never runs an SSH automation precheck on this computer', async () => {
  const marker = join(cwd, 'ran')
  const precheck = { command: writeMarkerCommand(marker), timeoutSeconds: 20 }

  const refused = await runAutomationPrecheck({
    precheck,
    target: { type: 'ssh', cwd, connectionId: 'devbox' }
  })
  expect(refused.exitCode).toBeNull()
  expect(refused.error).toBe('SSH targets are unsupported in this build.')
  expect(existsSync(marker)).toBe(false)

  // The same command does write the marker locally, so its absence above is the refusal.
  await runAutomationPrecheck({ precheck, target: { type: 'local', cwd } })
  expect(existsSync(marker)).toBe(true)
})

it('refuses a browser tunnel for an SSH host instead of routing it locally', async () => {
  const context = { executionHost: { kind: 'ssh', connectionId: 'devbox' } }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the refusal reads only executionHost.
  await expect(resolveBrowserNetworkExecutionRoute(context as never)).rejects.toMatchObject({
    code: 'unsupported_in_local_only_build',
    capability: 'ssh'
  })
})

it('opens an existing local path only for the local owner', async () => {
  await expect(resolveOwnedPathTarget(cwd, 'local')).resolves.toEqual({ ok: true, path: cwd })
  for (const owner of ['ssh:devbox', 'runtime:env-a', undefined, '', 'nonsense']) {
    await expect(resolveOwnedPathTarget(cwd, owner)).resolves.toEqual({
      ok: false,
      reason: 'remote-runtime-unsupported'
    })
  }
})
