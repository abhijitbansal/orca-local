import { resolveOwner } from '@/lib/workspace/ownership/resolve-owner'
import type { WorktreeOperationRouteState } from '@/lib/workspace/ownership/worktree-operation-route'
import type { AppState } from '../../../store/types'
import {
  ownWorkspaceEntries,
  ownWorkspaceValues,
  viewedWorkspaceEntries
} from '@/lib/workspace/ownership/own-workspace-entries'

/** Refuse desktop-runtime browser commands where a paired server owns or may own the workspace; its page registry is authoritative. */
export function isBrowserWorkspaceOwnedByPairedServer(
  state: WorktreeOperationRouteState,
  worktreeId: string
): boolean {
  const owner = resolveOwner(state, { workspaceId: worktreeId })
  // Why ambiguous refuses: rows on several hosts cannot prove this desktop owns the tab.
  return (
    owner.kind === 'ambiguous' ||
    (owner.kind === 'resolved' && owner.owner.endpoint.kind === 'environment')
  )
}

/** Desktop-rendered pages record explicit null runtime, including bridged managed-SSH pages; streamed paired-server pages do not. */
export function isDesktopRenderedBrowserTab(
  state: Pick<AppState, 'browserTabsByWorktree' | 'browserPagesByWorkspace'>,
  tabOrPageId: string
): boolean {
  for (const tabs of ownWorkspaceValues(state.browserTabsByWorktree)) {
    for (const tab of tabs) {
      const pages = state.browserPagesByWorkspace[tab.id] ?? []
      if (tab.id === tabOrPageId || pages.some((page) => page.id === tabOrPageId)) {
        return pages.length > 0 && pages.every((page) => page.browserRuntimeEnvironmentId === null)
      }
    }
  }
  return false
}

export function findBrowserTabWorktreeId(
  state: Pick<AppState, 'browserTabsByWorktree' | 'browserPagesByWorkspace'>,
  tabOrPageId: string
): string | null {
  for (const [worktreeId, tabs] of ownWorkspaceEntries(state.browserTabsByWorktree)) {
    for (const tab of tabs) {
      if (
        tab.id === tabOrPageId ||
        (state.browserPagesByWorkspace[tab.id] ?? []).some((page) => page.id === tabOrPageId)
      ) {
        return worktreeId
      }
    }
  }
  return null
}

/** Whether a teammate's viewed workspace holds this tab or page: theirs, so no request here acts on it. */
export function isViewedWorkspaceBrowserTab(
  state: Pick<AppState, 'browserTabsByWorktree' | 'browserPagesByWorkspace'>,
  tabOrPageId: string
): boolean {
  return viewedWorkspaceEntries(state.browserTabsByWorktree).some(([, tabs]) =>
    tabs.some(
      (tab) =>
        tab.id === tabOrPageId ||
        (state.browserPagesByWorkspace[tab.id] ?? []).some((page) => page.id === tabOrPageId)
    )
  )
}
