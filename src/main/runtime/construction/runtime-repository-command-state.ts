import type { ExecutionHostId } from '../../../shared/execution-host/execution-host'
import type { RuntimeTerminalAgentStatus } from '../../../shared/terminal/runtime/runtime-terminal-contracts'
import { RuntimeGitCommands } from '../integrations/git/orca-runtime-git'
import {
  LazyRuntimeRepositoryHooksCommands,
  LazyRuntimeRepositoryIssueCommand
} from '../repositories/lazy-runtime-repository-review-commands'
import { ClientHostedBrowserRowPublisher } from '../browser/client-pages/client-hosted-browser-row-publication'
import { getRuntimeBrowserPageRegistry } from '../browser/client-pages/runtime-browser-page-registry'
import { getBrowserHostLeaseRegistry } from '../browser-host/leases/browser-host-lease-registry-instance'
import { isWslMoveWorktreeBlocked } from '../../persistence/moving-wsl-projects/orchestration/wsl-move-background-backoff'
import { worktreeRowTarget } from '../../persistence/host-qualified-worktree-meta'
import {
  createBranchSwitchHost,
  storeBackedBranchSwitchSources
} from '../integrations/git/runtime-branch-switch-host'
import type { AgentModelCatalogService } from '../../native-chat/agent-model-catalog/agent-model-catalog-service-contract'
import { OrcaRuntimeWithFileCommands } from './runtime-file-command-state'
import { getWorktreeCreatePrefetchGitOptions } from '../../workspaces/execution-host/project-runtime-git-options'
import { projectGroupHookOwner } from '../../../shared/workspace-setup/hooks/workspace-hook-owner'

export abstract class OrcaRuntimeWithRepositoryCommands extends OrcaRuntimeWithFileCommands {
  protected readonly gitCommands = new RuntimeGitCommands({
    resolveRuntimeGitTarget: (selector) => this.resolveRuntimeGitTarget(selector),
    getRuntimeSettings: () => this.requireStore().getSettings(),
    getCommitMessageAgentEnvironment: () => this.accounts.getCommitMessageAgentEnvironment(),
    getStructuredAgentModelCatalog: () => this.structuredAgentModelCatalog(),
    // Override the resolver's one-second linked-issue cache so template generation sees link/unlink immediately.
    getWorktreeLinkedIssue: (worktreeId) => {
      const store = this.store
      // Unreadable means unknown: undefined retains cached linkedIssue; null would suppress it.
      if (!store?.getWorktreeMeta) {
        return undefined
      }
      return store.getWorktreeMeta(worktreeId)?.linkedIssue ?? null
    },
    getWorktreeLinkedIssueMeta: (worktreeId) => {
      const store = this.store
      if (!store?.getWorktreeMeta) {
        return undefined
      }
      const meta = store.getWorktreeMeta(worktreeId)
      return meta
        ? {
            linkedIssue: meta.linkedIssue,
            linkedGitLabIssue: meta.linkedGitLabIssue,
            linkedWorkItem: meta.linkedWorkItem
          }
        : null
    },
    // #17828/#17842: materialized git-sync has no store; persist remoteCreated here for orphan cleanup.
    persistMaterializedPushTarget: (worktree, pushTarget) => {
      const store = this.store
      const target = store ? worktreeRowTarget(store, worktree) : undefined
      if (!store || !target || isWslMoveWorktreeBlocked(target.id, target.hostId)) {
        return
      }
      store.setWorktreeMeta(target, { pushTarget })
    },
    ...createBranchSwitchHost({
      getStore: () => this.store,
      readAgentRows: () => this.getAgentStatusSnapshotFn?.() ?? [],
      readAgentPaneRows: (paneKey) => this.getAgentStatusSnapshotForPaneFn?.(paneKey) ?? [],
      ptys: () => this.ptysById.values(),
      paneOf: (pty) => this.paneOfPty(pty),
      terminalHandlesOf: (ptyId) => this.getExistingTerminalHandlesForPtyId(ptyId),
      hasSyncedTab: (tabId) => this.tabs.has(tabId),
      ...storeBackedBranchSwitchSources(() => this.store),
      probeProcess: (paneKey) => this.checkHookAgentPresenceFn?.(paneKey) ?? Promise.resolve(null),
      notifyBranchChanged: (repoId) => this.notifyBranchRenamed(repoId)
    })
  })

  protected abstract getExistingTerminalHandlesForPtyId(ptyId: string): string[]
  abstract structuredAgentModelCatalog(): Promise<AgentModelCatalogService | undefined>

  abstract notifyBranchRenamed(repoId: string): void
  abstract assertNoLiveChildWorker(ids: string | readonly string[], hostId?: ExecutionHostId): void

  /** Remote views consume raw bytes even with a hidden desktop; resync daemon marks so those streams are never thinned. */
  onRemoteTerminalViewPresenceChanged: ((ptyId: string) => void) | null = null

  protected readonly interactiveWaitProbesByPtyId = new Map<
    string,
    Promise<RuntimeTerminalAgentStatus | undefined>
  >()

  // Keystroke bursts share a cached proven-absent verdict instead of probing per send.
  protected readonly provenAbsentLeafPtyVerdicts = new Map<string, number>()

  protected readonly leafPtyAbsenceProbes = new Map<string, Promise<boolean>>()

  protected readonly repositoryHooks = new LazyRuntimeRepositoryHooksCommands({
    resolveRepo: (selector) => this.resolveRepoSelector(selector),
    resolveProjectGroupOwner: (groupId) => {
      const group = this.store?.getProjectGroups?.().find((entry) => entry.id === groupId)
      return group ? projectGroupHookOwner(group) : null
    },
    readCreateSourceHooks: async (repo, source) => {
      const { readCreateSourceSetupHooks } =
        await import('../../workspace-hooks/create-source-setup-hooks')
      return readCreateSourceSetupHooks({
        repo,
        source,
        runtime: this.remoteFetches,
        gitOptions: getWorktreeCreatePrefetchGitOptions(this.requireStore(), repo)
      })
    }
  })

  protected readonly repositoryIssueCommand = new LazyRuntimeRepositoryIssueCommand({
    resolveRepo: (selector) => this.resolveRepoSelector(selector),
    getLocalGitArgs: (repo) => this.getLocalGitExecutionOptionArgs(repo),
    getStore: () => this.store
  })

  protected readonly clientHostedBrowserRows = new ClientHostedBrowserRowPublisher({
    listClientPages: (worktreeId) => getRuntimeBrowserPageRegistry(this).pagesOf(worktreeId),
    getClientPage: (browserPageId) => getRuntimeBrowserPageRegistry(this).getPage(browserPageId),
    hasLivePlacement: (browserPageId) =>
      getBrowserHostLeaseRegistry(this).getPlacement(browserPageId) !== undefined,
    resolveDeviceName: (pairedDeviceId) => this.getPairedDeviceNameFn(pairedDeviceId),
    // No computer is paired in this build, so none is known to be the owner's.
    isOwnerDevice: () => false,
    getEmitter: () => {
      const notifier = this.notifier
      const send = notifier?.clientHostedBrowserRowsChanged
      return send ? (event) => send.call(notifier, event) : null
    }
  })

  /** Host rows follow which computers are the owner's: re-read once pairing loads or devices change. */
  republishClientHostedBrowserRows(): void {
    this.clientHostedBrowserRows.publishAll()
  }

  protected readonly persistedClientHostedBrowserWorktreeIds = new Set<string>()
}
