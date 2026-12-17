// Whose tab list a client reads and writes (teammate-rules.ts, rule 4): the routing, the guards on the
// host's list and window, the reads of a teammate's own list, and its lifetime (that of their share).
// The writes are in person-session-tab-writes.ts.
import type {
  RuntimeMobileSessionTabsResult,
  RuntimeMobileSessionTabsSnapshot
} from '../../../../shared/remote-runtime/session-graph/runtime-session-contracts'
import type { PersistedMobileClientTabSelections } from '../../../../shared/orca-profiles/persisted-state-types'
import {
  isTeammateTabList,
  viewedTabListOf,
  type TabListPerson,
  type TabOwner
} from '../../../bots/team-share/teammate-rules'
import {
  sessionTabListName,
  type SessionTabListName
} from '../../client/navigation/client-session-tab-selection'
import { OrcaRuntimeWithRuntimeId } from '../../construction/runtime-identity-state'
import {
  readerOfTabList,
  tabListOfPty,
  tabOwnerOfDevice,
  windowOwns
} from './person-workspace-target'
import {
  structuredConversationForked,
  titleStructuredConversationTabs
} from '../chat/structured-conversation-tab-title'
import {
  structuredConversationTabNamer,
  type SavedTabs
} from '../chat/structured-conversation-tab-namer'
import type { RuntimeMobileSessionProjectionHost } from '../../session-lifecycle/projection/runtime-mobile-session-projection-contract'
import { projectTabsWithBotHomePins } from '../../session-lifecycle/projection/bot-home-pinned-projection'
import { withTeammateTabListChangedAt } from '../../../persistence/loading-store/workspace-sessions/teammate-tab-list-stamp'
import { TEAMMATE_HOMES_SESSION_PARTITION } from '../../../../shared/workspace-session/teammate-homes-session-partition'
import type { OrcaRuntimeWithPruneMobileSessionTabGroupLayout as Projection } from '../../session-lifecycle/projection/prune-mobile-session-tab-group-layout'
import type { OrcaRuntimeWithScheduleMobileSessionTabsChanged as Publication } from '../publication/session-tabs-change-publication'

export abstract class OrcaRuntimeWithPersonSessionTabs extends OrcaRuntimeWithRuntimeId {
  protected abstract createMobileSessionTabsDelivery(
    ...args: Parameters<Publication['createMobileSessionTabsDelivery']>
  ): ReturnType<Publication['createMobileSessionTabsDelivery']>
  protected abstract withMobileSessionTabSenders(
    result: RuntimeMobileSessionTabsResult
  ): RuntimeMobileSessionTabsResult
  protected abstract getMobileSessionTabsForWorktree(
    ...args: Parameters<Publication['getMobileSessionTabsForWorktree']>
  ): ReturnType<Publication['getMobileSessionTabsForWorktree']>
  protected abstract emitMobileSessionTabsSnapshotToClient(
    ...args: Parameters<Publication['emitMobileSessionTabsSnapshotToClient']>
  ): ReturnType<Publication['emitMobileSessionTabsSnapshotToClient']>
  protected abstract projectMobileSessionTabsForClient(
    snapshot: RuntimeMobileSessionTabsResult,
    clientNavigationId?: string
  ): RuntimeMobileSessionTabsResult
  protected abstract getMobileSessionProjectionHost(): ReturnType<
    Projection['getMobileSessionProjectionHost']
  >
  abstract getExplicitSessionWorktreeIdSelector(selector: string | undefined): string | null
  /** A teammate's own workspace as their devices read it: their Home (`toWireTabList`), projected
   *  for `projectFor`'s picks first when given. */
  protected abstract teammateWorkspaceFrame(
    list: string,
    includeAgentSenders?: boolean,
    projectFor?: { clientNavigationId: string | undefined }
  ): RuntimeMobileSessionTabsResult
  /** A teammate's own workspace as the host keeps it, under its own key. */
  protected abstract teammateWorkspaceSnapshot(
    list: string,
    includeAgentSenders?: boolean
  ): RuntimeMobileSessionTabsResult
  abstract listMobileSessionTabs(
    worktreeSelector: string,
    clientNavigationId?: string,
    options?: { includeInitialSurfaceLaunch?: true; includeAgentSenders?: boolean }
  ): Promise<RuntimeMobileSessionTabsResult>

  abstract currentLocalStructuredSessionPresentation(
    sessionId: string
  ): { worktreeId: string; tabId: string } | null

  /** Whose tab list a client reads and writes in a workspace. No teammate shares a workspace in this
   *  build, so every client's is the host's. */
  protected tabOwnerOfClient(
    _clientNavigationId: string | undefined,
    worktreeId: string
  ): TabOwner {
    return tabOwnerOfDevice(worktreeId, null, this.store?.getBots?.() ?? [])
  }

  protected sessionTabListOf(
    clientNavigationId: string | undefined,
    worktreeId: string
  ): SessionTabListName {
    return sessionTabListName(this.tabOwnerOfClient(clientNavigationId, worktreeId))
  }

  /** Reads the saved lists and devices' picks, and keeps both saved in their one field. */
  protected wireSessionTabLists(persisted: PersistedMobileClientTabSelections | undefined): void {
    if (persisted) {
      this.clientSessionTabSelections.hydrate(persisted)
    }
    this.clientSessionTabSelections.setPersistListener(() => this.persistSessionTabLists())
    this.clientSessionTabSelections.setTabOwnerResolver((client, worktreeId) =>
      this.tabOwnerOfClient(client, worktreeId)
    )
  }

  private persistSessionTabLists(): void {
    this.store?.setMobileClientTabSelections?.(this.clientSessionTabSelections.serialize())
  }

  protected sessionTabListDeliverySource(list: SessionTabListName, worktreeId: string): unknown {
    return this.mobileSessionTabsByWorktree.deliverySource(
      list === 'host' ? worktreeId : tabListOfPty({ worktreeId, holder: list })
    )
  }

  /** Chat tabs titled for the list's reader (`readerOfTabList`), and their Home pinned: the host's
   *  list (the owner's), or a teammate's own (theirs, its chats named as their Home). */
  protected titledSessionTabsResult(
    snapshot: RuntimeMobileSessionTabsSnapshot,
    savedTabs: SavedTabs = () => undefined,
    projectionHost?: RuntimeMobileSessionProjectionHost
  ): RuntimeMobileSessionTabsResult {
    const { home, reader: of } = readerOfTabList(snapshot.worktree)
    const namer = structuredConversationTabNamer(home, savedTabs)
    const titled = titleStructuredConversationTabs(snapshot, namer, structuredConversationForked)
    const pinned = projectTabsWithBotHomePins(
      this.store,
      titled,
      projectionHost ?? this.getMobileSessionProjectionHost(),
      {
        home,
        of
      }
    )
    return withTeammateTabListChangedAt(
      pinned,
      this.store?.getWorkspaceSession?.(TEAMMATE_HOMES_SESSION_PARTITION)
    )
  }

  /** A teammate's own list in this workspace, projected for the client's picks when `project`; null
   *  when the client reads the host's. */
  protected ownSessionTabListFrame(
    worktreeId: string,
    clientNavigationId: string | undefined,
    includeAgentSenders?: boolean,
    project = false
  ): RuntimeMobileSessionTabsResult | null {
    const owner = this.tabOwnerOfClient(clientNavigationId, worktreeId)
    return isTeammateTabList(owner)
      ? this.teammateWorkspaceFrame(
          tabListOfPty({ worktreeId, holder: owner }),
          includeAgentSenders,
          project ? { clientNavigationId } : undefined
        )
      : null
  }

  /** The census a client reads, projected for it: a teammate's own Home list stands in for the
   *  host's there, empty or not. */
  protected projectSessionTabsCensus(
    frames: readonly RuntimeMobileSessionTabsResult[],
    clientNavigationId: string | undefined,
    _includeAgentSenders?: boolean
  ): RuntimeMobileSessionTabsResult[] {
    return frames
      .filter((frame) => windowOwns(frame.worktree))
      .map((frame) => this.projectMobileSessionTabsForClient(frame, clientNavigationId))
  }

  /** The tab list a client reads in a workspace, before its own focus is applied, keyed as the host
   *  keeps it (a teammate's own workspace by its own key). */
  protected async sessionTabListOfClient(
    worktreeId: string,
    clientNavigationId: string | undefined
  ): Promise<RuntimeMobileSessionTabsResult> {
    const owner = this.tabOwnerOfClient(clientNavigationId, worktreeId)
    // A teammate's own workspace as the host keeps it: picks and navigation apply to it there.
    return isTeammateTabList(owner)
      ? this.teammateWorkspaceSnapshot(tabListOfPty({ worktreeId, holder: owner }), false)
      : await this.getMobileSessionTabsForWorktree(worktreeId, undefined, {
          includeAgentSenders: false
        })
  }

  /** The list a read of `person`'s tabs names (`viewedTabListOf`), as it is: no device's pick laid
   *  over it, so a watcher reads no one's focus and changes nothing by reading. */
  async listViewedSessionTabs(
    worktreeSelector: string,
    person: TabListPerson,
    options?: { includeAgentSenders?: boolean }
  ): Promise<{ list: SessionTabListName; frame: RuntimeMobileSessionTabsResult }> {
    const worktreeId =
      this.getExplicitSessionWorktreeIdSelector(worktreeSelector) ??
      (await this.resolveWorkspaceSelector(worktreeSelector)).id
    const list = viewedTabListOf(worktreeId, person, this.store?.getBots?.() ?? [])
    if (list === null) {
      throw new Error('unknown_tab_list_person')
    }
    return {
      list,
      frame: isTeammateTabList(list)
        ? this.teammateWorkspaceFrame(
            tabListOfPty({ worktreeId, holder: list }),
            options?.includeAgentSenders
          )
        : await this.listMobileSessionTabs(worktreeSelector, undefined, options)
    }
  }
}
