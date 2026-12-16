import { expect, it, vi } from 'vitest'
import { RuntimeClient } from '../runtime/client'
import { WORKTREE_ACTIVATE_HANDLERS } from './worktree-activate'

// The clause that tells each host window outcome apart in the printed line.
const OUTCOME_CLAUSE = {
  requested: /^Asked the Orca window on /,
  none: /^No Orca window is open on /,
  unavailable: /^Could not reach the Orca window on /,
  unreported: /^Asked (?!the Orca window)/
} as const

// [host window outcome, outcome branch]
it.each([
  ['requested', 'requested'],
  ['none', 'none'],
  ['unavailable', 'unavailable'],
  [undefined, 'unreported']
] as const)('reports the window outcome for %s on this computer', async (hostWindow, branch) => {
  const client = new RuntimeClient(process.cwd(), undefined, null, null)
  vi.spyOn(client, 'call').mockResolvedValue({
    id: 'activate',
    ok: true,
    result: { worktreeId: 'scan', ...(hostWindow ? { hostWindow } : {}) },
    _meta: { runtimeId: 'host' }
  })
  const output = vi.spyOn(console, 'log').mockImplementation(() => {})
  try {
    await WORKTREE_ACTIVATE_HANDLERS['worktree activate']({
      client,
      cwd: process.cwd(),
      flags: new Map([['worktree', 'id:repo::/scan']]),
      json: false
    })
    const line = String(output.mock.lastCall?.[0])
    expect(line).toContain('this computer')
    for (const [outcome, clause] of Object.entries(OUTCOME_CLAUSE)) {
      expect(clause.test(line)).toBe(outcome === branch)
    }
  } finally {
    output.mockRestore()
  }
})
