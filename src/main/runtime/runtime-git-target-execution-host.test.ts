// The worktree's host decides where its Git commands run; a removed host is refused, never run here (#11163).
import { execFileSync } from 'node:child_process'
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  BrowserWindow: { fromId: vi.fn(() => null) },
  webContents: { fromId: vi.fn(() => null) },
  ipcMain: { on: vi.fn(), removeListener: vi.fn() },
  app: { getPath: vi.fn(() => '/tmp'), isPackaged: false }
}))

import { ExecutionHostNotDispatchableError } from '../providers/execution-host-provider-dispatch'
import { OrcaRuntimeService } from './orca-runtime'

let repoPath = ''

// A real checkout with a change, so a refused command that ran here anyway would succeed.
beforeEach(() => {
  repoPath = realpathSync(mkdtempSync(join(tmpdir(), 'orca-git-target-')))
  execFileSync('git', ['init', '-q', repoPath])
  writeFileSync(join(repoPath, 'changed.txt'), 'x')
})

afterEach(() => {
  rmSync(repoPath, { recursive: true, force: true })
})

function readStatus(repos: readonly Record<string, unknown>[], hostId?: string) {
  const rows = repos.map((repo) => ({ id: 'repo-shared', path: repoPath, ...repo }))
  const store = {
    getSettings: () => ({ disabledTuiAgents: [], workspaceDir: tmpdir() }),
    getProjectHostSetups: () => [],
    getProjects: () => [],
    getRepos: () => rows,
    getRepo: (id: string) => rows.find((repo) => repo.id === id)
  }
  const runtime = new OrcaRuntimeService(store as never)
  const worktreeId = `repo-shared::${repoPath}`
  vi.spyOn(
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: spies on a private method that exists on the class.
    runtime as unknown as { resolveGitWorktreeSelector: () => Promise<unknown> },
    'resolveGitWorktreeSelector'
  ).mockResolvedValue({
    id: worktreeId,
    repoId: 'repo-shared',
    path: repoPath,
    git: { path: repoPath, branch: 'main', isBare: false, isMainWorktree: true },
    ...(hostId ? { hostId } : {})
  })
  return runtime.getRuntimeGitStatus(`id:${worktreeId}`)
}

it('reads a local worktree here even when its row keeps a stale SSH connection', async () => {
  const status = await readStatus([{ executionHostId: 'local', connectionId: 'devbox' }], 'local')
  expect(status.entries.map((entry) => entry.path)).toEqual(['changed.txt'])
})

it('refuses an SSH worktree', async () => {
  await expect(readStatus([{ connectionId: 'devbox' }], 'ssh:devbox')).rejects.toThrow(
    'SSH remotes are not supported in this build'
  )
})

it('refuses a remote-runtime worktree, with or without a nested SSH target', async () => {
  for (const nested of [{}, { connectionId: 'nested-1' }]) {
    await expect(
      readStatus([{ executionHostId: 'runtime:env-a', ...nested }], 'runtime:env-a')
    ).rejects.toThrow(ExecutionHostNotDispatchableError)
  }
})

it('refuses to guess when rows disagree and the worktree names no host', async () => {
  await expect(readStatus([{ connectionId: 'devbox' }, {}])).rejects.toThrow(
    'worktree_execution_host_unresolved'
  )
})
