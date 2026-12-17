import { describe, expect, it } from 'vitest'
import type { RuntimeMobileSessionTabsSnapshot } from '../../../../shared/remote-runtime/session-graph/runtime-session-contracts'
import { FLOATING_TERMINAL_WORKTREE_ID } from '../../../../shared/workspace/identity/floating-workspace-id'
import {
  ownsBrowserTabBarWorkspace,
  resolveBrowserHostWorkspaceSelector
} from './browser-host-workspaces'

const SSH_WORKSPACE = 'repo-on-ssh-host::/home/me/app'

function snapshot(pageIds: string[]): RuntimeMobileSessionTabsSnapshot {
  return {
    worktree: SSH_WORKSPACE,
    publicationEpoch: 'epoch',
    snapshotVersion: 1,
    activeGroupId: null,
    activeTabId: null,
    activeTabType: null,
    tabs: [],
    browserPageInventory: pageIds.map((browserPageId) => ({
      browserPageId,
      browserWorkspaceId: 'browser-workspace',
      title: 'Page',
      url: 'https://example.com/',
      profileId: null,
      loadError: null,
      certificateFailure: null
    }))
  }
}

const notInCatalog = (): Promise<{ id: string }> => Promise.reject(new Error('selector_not_found'))

describe('resolveBrowserHostWorkspaceSelector', () => {
  it('serves a workspace another runtime owns only while this window renders pages there', async () => {
    await expect(
      resolveBrowserHostWorkspaceSelector(
        `id:${SSH_WORKSPACE}`,
        notInCatalog,
        new Map([[SSH_WORKSPACE, snapshot(['page-1'])]])
      )
    ).resolves.toEqual({ id: SSH_WORKSPACE })

    await expect(
      resolveBrowserHostWorkspaceSelector(
        `id:${SSH_WORKSPACE}`,
        notInCatalog,
        new Map([[SSH_WORKSPACE, snapshot([])]])
      )
    ).rejects.toThrow('selector_not_found')
  })

  it('serves Floating Workspace without a page inventory', async () => {
    const resolveFloating = (): Promise<{ id: string }> =>
      resolveBrowserHostWorkspaceSelector(
        `id:${FLOATING_TERMINAL_WORKTREE_ID}`,
        notInCatalog,
        new Map()
      )

    await expect(resolveFloating()).resolves.toEqual({ id: FLOATING_TERMINAL_WORKTREE_ID })
  })
})

describe('ownsBrowserTabBarWorkspace', () => {
  const emptyStore = { getRepos: () => [], getFolderWorkspaces: () => [] }

  it('owns Floating Workspace', () => {
    expect(ownsBrowserTabBarWorkspace(emptyStore, FLOATING_TERMINAL_WORKTREE_ID)).toBe(true)
  })
})
