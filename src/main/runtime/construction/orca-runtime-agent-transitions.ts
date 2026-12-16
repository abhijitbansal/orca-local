import type { AdmittedMessage } from '../../native-chat/agent-session-wire/host/structured-agent-session-host-types'
import { watchHookRowsForCrews } from '../orchestration/crew/crew-changes'
import { worktreesUnderHomes } from '../../bots/bot-handed-workspaces'
import { botChatTakingMail } from '../rpc/methods/bots-chats'
import { watchMovedWorkerResumeSessions } from '../rpc/methods/orchestration/worker/follow-up/worker-resume-session-capture'
import { AgentTransitionDetector } from '../../agent-hooks/observations/agent-transition-detector'
import {
  followAgentPhasesForBots,
  followWorktreeLifecycleForBots
} from '../../bots/bot-change-notices'
import { folderWorkspaceKey } from '../../../shared/workspace/identity/workspace-scope'
import {
  OrcaRuntimeWithTerminalWorkerRestartResume,
  unrefTimer
} from './orca-runtime-terminal-worker-restart-resume'
import type { AgentStatusStoreView } from '../sidebar-inputs/workspace-facts/workspace-activity-facts-producer'
import { subscribeHookStatusTitles } from '../terminal/layout/hook-status-title-subscription'
import { TerminalWorkerTurnStops } from '../orchestration/workers/turn-stops/terminal-worker-turn-stops'
import { createRuntimeTerminalWorkerApprovals } from '../orchestration/workers/approvals/terminal-worker-approvals'
import type { WorkerTerminalResourceRow } from '../orchestration/terminal-authority/release/worker-terminal-ownership'
import { resolveStructuredWorkerIdentity } from '../orchestration/terminal-authority/structured-sessions/structured-worker-authority'
import {
  chatStatusInTurn,
  terminalPhaseInTurn
} from '../orchestration/terminal-authority/release/worker-auto-release-activity'
import { getStructuredAgentSessionHost } from '../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { ORCA_SIDEBAR_INPUTS_IS_MAIN } from '../../../shared/sidebar-list/feed/sidebar-inputs-switch'
import { WorktreeRowsChanges } from '../client/events/worktree-rows-change-events'
import { isOwnerFiled } from '../terminal/records/pty-audience'
import { TerminalUsageLimit } from '../terminal/recovery/terminal-usage-limit'

/**
 * Owns the runtime's agent transition detector. No phone push, connector or paired-device seam
 * exists in this build.
 */
export abstract class OrcaRuntimeWithAgentTransitions extends OrcaRuntimeWithTerminalWorkerRestartResume {
  readonly agentTransitions = new AgentTransitionDetector({
    resolveTabWorktreeId: (tabId) => this.tabs.get(tabId)?.worktreeId,
    subscribeToPtyExit: (ptyId, listener) => this.subscribeToPtyExit(ptyId, listener),
    now: Date.now
  })
  protected readonly terminalUsageLimit = new TerminalUsageLimit({
    isSwitchingEnabled: () => this.store?.getSettings().automaticAccountSwitching === true,
    adapters: () => this.getAutomaticSwitchRuntime().adapters,
    paneMover: () => this.getAutomaticSwitchRuntime().paneMover,
    hostLaunchHome: (provider) => this.resolveStructuredAgentAccountHome(provider, 'read'),
    readHookRow: (paneKey) => this.agentTransitions.latestRow(paneKey),
    phaseOf: (paneKey) => this.agentTransitions.phaseOf(paneKey),
    readCooldowns: (provider) => this.getAutomaticSwitchRuntime().readCooldowns(provider),
    now: Date.now
  })
  private readonly terminalWorkerResolution = {
    getDb: () => this.workerTurnStopReportDeps.getDb(),
    getHandle: (paneKey: string) => this.getTerminalHandleForPaneKey(paneKey),
    getProcessIncarnation: (handle: string) => this.getTerminalProcessIncarnation(handle)
  }
  /** Terminal workers' waiting permission prompts, answerable by their coordinator. */
  readonly terminalWorkerApprovals = createRuntimeTerminalWorkerApprovals({
    workerTurnStopReportDeps: this.workerTurnStopReportDeps,
    terminalWorkerResolution: this.terminalWorkerResolution,
    getPtyRecordForPaneKey: (paneKey) => this.getPtyRecordForPaneKey(paneKey),
    readCaughtUpRuledScreen: (ptyId) => this.readCurrentTrustedScreen(ptyId),
    readAgentType: (paneKey) => this.agentTransitions.latestRow(paneKey)?.agentType,
    isPaneWorking: (paneKey) => this.agentTransitions.phaseOf(paneKey) === 'working',
    sendTerminal: (handle, action, options) => this.sendTerminal(handle, action, options),
    setTimer: unrefTimer
  })
  // The execution host observes its own panes, so local workers are all seen.
  protected readonly terminalWorkerTurnStops = new TerminalWorkerTurnStops({
    ...this.workerTurnStopReportDeps,
    ...this.terminalWorkerResolution,
    readHookRow: (paneKey) => this.agentTransitions.latestRow(paneKey),
    awaitLimitSwitch: (paneKey, stateStartedAt) =>
      this.terminalUsageLimit.awaitLimitSwitch(paneKey, stateStartedAt),
    classifyLimit: (row, now) => this.terminalUsageLimit.classifyLimit(row, now),
    setTimer: unrefTimer,
    readScreen: (handle) => this.readTerminal(handle, { screen: true, limit: 15 }),
    takeOpenApproval: (paneKey, dispatchId) =>
      this.terminalWorkerApprovals.takeOpenApproval(paneKey, dispatchId),
    markApprovalReported: (approvalId) => this.terminalWorkerApprovals.markReported(approvalId)
  })

  // The sidebar feed's activity facts already announce row changes when it is on.
  private readonly worktreeRowsChanges = ORCA_SIDEBAR_INPUTS_IS_MAIN
    ? null
    : new WorktreeRowsChanges((event) => this.emitClientEvent(event))

  protected override hasOpenApproval(paneKey?: string): boolean {
    return this.terminalWorkerApprovals.hasOpenApproval(paneKey)
  }

  protected onTitleAgentStatusChanged(): void {
    this.worktreeRowsChanges?.changed()
  }

  /** The connector seam; no connectors exist in this build, so every connector call is refused. */
  getExternalConversationSeam(): null {
    return null
  }

  /** Inert: no bot thread arrives from a connector here, so none is ever new. */
  readonly markBotThreadSeen = (..._args: unknown[]): void => {}

  /** Inert: no chat is mirrored to a connector thread here. */
  onChatMessageAdmitted(_message: AdmittedMessage): void {}

  /** The bot whose home a worktree is, or whose home it sits under (its agents work for that bot). */
  private botOfWorkspace(worktreeId: string): string | null {
    const homes = new Map<string, string>(
      this.bots.list().map((bot) => [folderWorkspaceKey(bot.folderWorkspaceId), bot.id])
    )
    const home = homes.get(worktreeId)
    if (home) {
      return home
    }
    const handed = worktreesUnderHomes(this.store?.getAllWorkspaceLineage?.() ?? {}, [
      ...homes.keys()
    ])
    for (const [homeKey, ids] of handed) {
      if (ids.has(worktreeId)) {
        return homes.get(homeKey) ?? null
      }
    }
    return null
  }

  /** A bot's new thread shows in its Activity without waiting for an agent to start. */
  onConversationLinked(): void {
    this.botChangeNotices.changed({ kinds: ['threads'] })
  }

  /** The desktop's link to the Orca Cloud connector; none exists in this build. */
  getConnectorCloud(): null {
    return null
  }

  constructor(...args: ConstructorParameters<typeof OrcaRuntimeWithTerminalWorkerRestartResume>) {
    super(...args)
    this.servedOrcaProfileId = args[2]?.servedOrcaProfileId ?? null
    this.automation.botChat = (bot, id) => botChatTakingMail(this, bot, id)
    // Subscribe before worker turn-stops so in-flight switches register synchronously.
    this.agentTransitions.subscribe((change) => this.terminalUsageLimit.observe(change))
    followAgentPhasesForBots(this.agentTransitions, this.botChangeNotices, {
      hasBots: () => this.bots.list().length > 0,
      botOfWorkspace: (worktreeId) => this.botOfWorkspace(worktreeId),
      botOfPane: (paneKey) => {
        const index = this.botChatTreeIndex
        const byPane = index?.botOfPane(paneKey)
        if (byPane) {
          return byPane
        }
        // A worker pane's Dispatch names its bot once the index has placed it.
        const dispatchId = this.getAgentStatusOrchestrationContextForPaneKey(paneKey)?.dispatchId
        return dispatchId ? (index?.botOfDispatch(dispatchId) ?? null) : null
      },
      groupRoomOf: (sessionId) => this.botSessions.groupRoomOf(sessionId)?.group.id ?? null,
      workerPane: (paneKey) =>
        this.getAgentStatusOrchestrationContextForPaneKey(paneKey) !== undefined,
      readEveryBot: () => this.botChatTreeIndex?.readEveryBot() !== false
    })
    followWorktreeLifecycleForBots(
      (listener) => this.onWorktreeLifecycle(listener),
      this.botChangeNotices,
      (worktreeId) => {
        const index = this.botChatTreeIndex
        const find = () => this.botOfWorkspace(worktreeId) ?? index?.botOfWorktree(worktreeId)
        // A bot the index has not read yet may own it: read those once; every bot re-reads if one can't be.
        let botId = find()
        if (!botId && index) {
          if (!index.readEveryBot()) {
            return { kinds: ['workers'] }
          }
          botId = find()
        }
        return botId ? { botIds: [botId], kinds: ['workers'] } : null
      }
    )
    this.agentTransitions.subscribe((change) =>
      this.terminalWorkerApprovals.observePaneChange(change)
    )
    this.agentTransitions.subscribe((change) => this.terminalWorkerTurnStops.observe(change))
    this.agentTransitions.subscribe((change) => this.workerAutoReleaseActivity.observePane(change))
    const saveMovedWorkerSessions = watchMovedWorkerResumeSessions(
      this,
      () => this._orchestrationDb
    )
    this.subscribeAgentProviderSessionChangesFn?.((sessions) => {
      try {
        saveMovedWorkerSessions(sessions)
      } catch (error) {
        console.warn('[orchestration] a worker conversation change was not saved', error)
      }
    })
  }

  /** Whether a worker's agent is in a turn now, working or waiting on the user; an automatic close never takes one. */
  isWorkerAgentInTurn(
    resource: Pick<WorkerTerminalResourceRow, 'pane_key' | 'terminal_handle'>
  ): boolean {
    const structured = resolveStructuredWorkerIdentity(
      resource.terminal_handle,
      this._orchestrationDb
    )
    if (structured) {
      return chatStatusInTurn(
        getStructuredAgentSessionHost()?.readStatusSummary(structured.sessionId)?.status
      )
    }
    return (
      resource.pane_key !== null &&
      terminalPhaseInTurn(this.agentTransitions.phaseOf(resource.pane_key))
    )
  }

  /** Attach after higher layers subscribe; also drive generated tab titles. */
  attachAgentStatusStore(store: AgentStatusStoreView): () => void {
    // Before any row is read: each is filed under its terminal's workspace as it arrives.
    store.setHookRowWorkspace?.((row) => this.hookRowWorkspace(row))
    const detachTransitions = this.agentTransitions.attach(store)
    const detachCrew = watchHookRowsForCrews(store, this.crewChanges, this.crewStatusFreshness)
    this.crewChanges.notify(new Set(['status', 'names']))
    // The owner's paired devices hear of the owner's rows alone.
    const detachRows = store.subscribeStatusRowMutations(({ before, after }) => {
      if ([before, after].some((row) => row && isOwnerFiled(row.worktreeId))) {
        this.worktreeRowsChanges?.changed()
      }
    })
    const subscribe = store.subscribeEnrichedStatus?.bind(store)
    const detachTitles = subscribe
      ? subscribeHookStatusTitles({ subscribeEnrichedStatus: subscribe }, this)
      : () => {}
    return () => {
      detachCrew()
      detachRows()
      this.crewChanges.notify(new Set(['status', 'names']))
      detachTitles()
      detachTransitions()
      store.setHookRowWorkspace?.(null)
    }
  }
}
