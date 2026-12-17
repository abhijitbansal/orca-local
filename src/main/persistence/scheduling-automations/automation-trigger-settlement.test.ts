import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { closeTestStores, createStore, testState } from '../persistence-test-harness'

vi.mock('electron', () => ({ app: { getPath: () => testState.dir } }))

beforeEach(() => {
  testState.dir = mkdtempSync(join(tmpdir(), 'orca-automation-triggers-'))
})

afterEach(() => {
  closeTestStores()
  rmSync(testState.dir, { recursive: true, force: true })
})

// A saved `once` on an old project automation reads as expired, so the next tick deletes it unrun.
it('refuses to turn a recurring project automation into a run-once one', async () => {
  const store = await createStore()
  store.addRepo({ id: 'r1', path: '/repo', displayName: 'test', badgeColor: '#fff', addedAt: 1 })
  const automation = store.createAutomation({
    name: 'Nightly',
    prompt: 'Check',
    agentId: 'claude',
    projectId: 'r1',
    workspaceMode: 'existing',
    workspaceId: 'r1::wt1',
    timezone: 'UTC',
    rrule: '0 3 * * *',
    dtstart: 1
  })

  expect(() => store.updateAutomation(automation.id, { once: {} })).toThrow(
    'Only bot automations can run once.'
  )
  expect(store.listAutomations()[0]).not.toHaveProperty('once')
})
