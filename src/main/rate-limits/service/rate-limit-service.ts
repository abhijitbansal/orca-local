import type { BrowserWindow } from 'electron'
import type { ClaudeStatusLineRateLimits } from '../../../shared/agent-usage/rate-limits/claude-statusline-rate-limits'
import type {
  AntigravityAccountUsage,
  ProviderRateLimits,
  RateLimitRuntimeTarget,
  RateLimitState,
  UsageReadingAccount
} from '../../../shared/agent-usage/rate-limits/rate-limit-types'
import { indexAccountUsageObservations } from '../../../shared/agent-usage/rate-limits/account-usage-observations'
import type { AccountUsageUpdate } from '../../../shared/agent-usage/rate-limits/rate-limit-usage-updates'
import { liveClaudeUsageReading } from './live-claude-usage-reading'
import type { AccountStreamUsage } from './service-publication'
import {
  normalizeClaudeAccountSelectionTarget,
  normalizeClaudeConfigDir,
  normalizeCodexAccountSelectionTarget,
  type ClaudeAccountSelectionTarget,
  type ClaudeAuthPreparationResolver,
  type CodexAccountSelectionTarget,
  type InternalRateLimitState,
  type NormalizedClaudeAccountSelectionTarget,
  type NormalizedCodexAccountSelectionTarget
} from './service-types'

export type { InactiveCodexAccountInfo } from './service-types'

type ClaudeAuthSnapshot = {
  configDir: string | null
  provenance: string
  readingAccount?: UsageReadingAccount
}

/**
 * Local-only rate-limit state. Nothing here polls a vendor: the only producer is the Claude
 * statusline hook (`ingestLiveClaudeRateLimits`), which a running `claude` CLI posts to the
 * loopback hook server. Every other provider slot stays `null`.
 */
export class RateLimitService {
  private state: InternalRateLimitState = {
    claude: null,
    codex: null,
    gemini: null,
    opencodeGo: null,
    kimi: null,
    antigravity: null,
    minimax: null,
    grok: null,
    cursor: null,
    copilot: null,
    zcode: null,
    muse: null,
    deepseek: null
  }
  private claudeFetchTarget: NormalizedClaudeAccountSelectionTarget = {
    runtime: 'host',
    wslDistro: null
  }
  private codexFetchTarget: NormalizedCodexAccountSelectionTarget = {
    runtime: 'host',
    wslDistro: null
  }
  private antigravityFetchTarget: RateLimitRuntimeTarget = { runtime: 'host', wslDistro: null }
  private claudeAuthPreparationResolver: ClaudeAuthPreparationResolver | null = null
  private claudeAuthSnapshot: ClaudeAuthSnapshot | null = null
  // Why: a switch during the resolver await must not attribute the outgoing account's posts to the new bar.
  private claudeSnapshotGeneration = 0
  private claudeAccountGeneration = 0
  private codexAccountGeneration = 0
  private usageRevision = 0
  private readonly stateListeners = new Set<(state: AccountStreamUsage) => void>()
  private mainWindow: BrowserWindow | null = null
  private publishToWindows: ((state: RateLimitState) => void) | null = null
  private detachWindowListeners: (() => void) | null = null

  attach(mainWindow: BrowserWindow, publishToWindows?: (state: RateLimitState) => void): void {
    this.detachWindowListeners?.()
    this.mainWindow = mainWindow
    this.publishToWindows = publishToWindows ?? null
    const onClosed = (): void => {
      if (this.mainWindow === mainWindow) {
        this.mainWindow = null
      }
      this.detachWindowListeners = null
    }
    mainWindow.on('closed', onClosed)
    this.detachWindowListeners = () => mainWindow.removeListener('closed', onClosed)
  }

  stop(): void {
    this.detachWindowListeners?.()
    this.detachWindowListeners = null
    this.mainWindow = null
  }

  onStateChange(listener: (state: AccountStreamUsage) => void): () => void {
    this.stateListeners.add(listener)
    return () => {
      this.stateListeners.delete(listener)
    }
  }

  // Why never called: every reading goes out whole through `onStateChange`, so there are no per-account deltas.
  onUsageChange(
    _listener: (
      updates: AccountUsageUpdate[],
      legacy: AccountUsageUpdate[],
      revision: number
    ) => void
  ): () => void {
    return () => {}
  }

  accountUsageDeltasEnabled(): boolean {
    return false
  }

  /** A viewer would only speed up polling, and nothing polls. */
  addUsageViewer(): () => void {
    return () => {}
  }

  cachedUsageRevision(): number {
    return this.usageRevision
  }

  /** Account switches so far per provider, so a roster read can tell that one happened meanwhile. */
  getAccountRefreshGenerations(): readonly [claude: number, codex: number] {
    return [this.claudeAccountGeneration, this.codexAccountGeneration]
  }

  async getState(): Promise<RateLimitState> {
    return this.snapshotState()
  }

  async getStateForAccountStream(): Promise<AccountStreamUsage> {
    return { rateLimits: this.snapshotState(), usageRevision: this.usageRevision }
  }

  /** Only the selected Claude account has a reading here; every other account's usage is unknown. */
  cachedAccountUsage(provider: 'claude' | 'codex', _forSwitch = false) {
    return indexAccountUsageObservations<ProviderRateLimits>(this.state[provider], [])
  }

  // Why empty: saved Antigravity accounts are only listed here beside a quota read from Google.
  cachedAntigravityAccounts(): AntigravityAccountUsage[] {
    return []
  }

  private snapshotState(): RateLimitState {
    return {
      ...this.state,
      // Why: no vendor is polled any more, so a configured credential would only pin a permanent loading skeleton.
      minimaxCookieConfigured: false,
      minimaxApiKeyConfigured: false,
      opencodeGoApiKeyConfigured: false,
      grokAuthConfigured: false,
      cursorAuthConfigured: false,
      copilotAuthConfigured: false,
      zcodePlanApiKeyConfigured: false,
      deepseekApiKeyConfigured: false,
      claudeTarget: this.claudeFetchTarget,
      codexTarget: this.codexFetchTarget,
      antigravityTarget: this.antigravityFetchTarget,
      inactiveClaudeAccounts: [],
      inactiveCodexAccounts: [],
      antigravityAccounts: []
    }
  }

  // Why no eager capture: the resolver runs `syncForCurrentSelection`, which must not race a surviving daemon
  // Claude at startup (see main-process-ready-foundation.ts); the first statusline post or target change captures it.
  setClaudeAuthPreparationResolver(resolver: ClaudeAuthPreparationResolver): void {
    this.claudeAuthPreparationResolver = resolver
  }

  setClaudeFetchTarget(target?: ClaudeAccountSelectionTarget): void {
    this.claudeFetchTarget = normalizeClaudeAccountSelectionTarget(target)
  }

  setCodexFetchTarget(target?: CodexAccountSelectionTarget): void {
    this.codexFetchTarget = normalizeCodexAccountSelectionTarget(target)
  }

  setAntigravityFetchTarget(target: RateLimitRuntimeTarget): void {
    this.antigravityFetchTarget = target
  }

  /** Nothing to fetch: answers with the readings already posted by running sessions. */
  async refresh(): Promise<RateLimitState> {
    return this.getState()
  }

  async refreshForClaudeAccountChange(
    _outgoingAccountId?: string | null,
    target?: ClaudeAccountSelectionTarget
  ): Promise<RateLimitState> {
    // Why: an account switch keeps the same runtime target but still changes whose usage the bar shows.
    return this.refreshClaude(target, true)
  }

  async refreshClaudeForTarget(target?: ClaudeAccountSelectionTarget): Promise<RateLimitState> {
    return this.refreshClaude(target, false)
  }

  private async refreshClaude(
    target: ClaudeAccountSelectionTarget | undefined,
    forceReset: boolean
  ): Promise<RateLimitState> {
    const nextTarget = normalizeClaudeAccountSelectionTarget(target)
    const shouldReset = forceReset || !this.isSameClaudeTarget(this.claudeFetchTarget, nextTarget)
    this.claudeFetchTarget = nextTarget
    if (shouldReset) {
      this.claudeAccountGeneration += 1
      // Why: posts from the outgoing target's sessions must not land on the incoming bar mid-switch.
      this.claudeAuthSnapshot = null
      // Why: live windows belong to the previous target; the next statusline post repopulates the bar.
      this.updateState({ ...this.state, claude: null })
    }
    await this.captureClaudeAuthSnapshot()
    return this.getState()
  }

  private isSameClaudeTarget(
    left: NormalizedClaudeAccountSelectionTarget,
    right: NormalizedClaudeAccountSelectionTarget
  ): boolean {
    return left.runtime === right.runtime && left.wslDistro === right.wslDistro
  }

  async refreshForCodexAccountChange(
    _outgoingAccountId?: string | null,
    target?: CodexAccountSelectionTarget
  ): Promise<RateLimitState> {
    return this.refreshCodexForTarget(target)
  }

  async refreshCodexForTarget(target?: CodexAccountSelectionTarget): Promise<RateLimitState> {
    this.codexFetchTarget = normalizeCodexAccountSelectionTarget(target)
    this.codexAccountGeneration += 1
    this.updateState({ ...this.state, codex: null })
    return this.getState()
  }

  // Why kept: account services call these on removal; there is no inactive cache any more, so only the snapshot is republished.
  evictInactiveClaudeCache(_accountId: string): void {
    this.pushToRenderer()
  }

  evictInactiveCodexCache(_accountId: string): void {
    this.pushToRenderer()
  }

  async refreshForAntigravityAccountChange(
    target: RateLimitRuntimeTarget,
    _options?: { outgoingAccountId?: string | null; skipFetch?: boolean }
  ): Promise<RateLimitState> {
    this.antigravityFetchTarget = target
    return this.getState()
  }

  // Why inert: there is no saved Antigravity reading to relabel, reorder or forget.
  async syncAntigravityAccountsSnapshot(
    _target?: RateLimitRuntimeTarget,
    _options?: { refreshIfActiveChanged?: boolean }
  ): Promise<void> {}

  updateAntigravityAccountDisplayName(
    _target: RateLimitRuntimeTarget,
    _accountId: string,
    _displayName: string | undefined
  ): void {}

  // Why inert: readings live in memory for the selected account only, and an account change clears them.
  deleteAccountReadings(_provider: 'claude' | 'codex' | 'antigravity', _accountId: string): void {}

  /** Live usage windows forwarded from a Claude session's statusLine command. */
  ingestLiveClaudeRateLimits(event: ClaudeStatusLineRateLimits): void {
    const snapshot = this.claudeAuthSnapshot
    if (!snapshot) {
      console.debug('[rate-limits] dropped live Claude usage: no auth snapshot yet', {
        eventConfigDir: event.configDir
      })
      void this.captureClaudeAuthSnapshot()
      return
    }
    // Why: sessions of other accounts (or other runtimes) report their own quota; mixing them into the active account's bar would lie.
    if (normalizeClaudeConfigDir(event.configDir) !== snapshot.configDir) {
      console.debug('[rate-limits] dropped live Claude usage: configDir mismatch', {
        eventConfigDir: event.configDir,
        snapshotConfigDir: snapshot.configDir
      })
      return
    }
    const claude = liveClaudeUsageReading(event, this.state.claude, snapshot)
    if (claude) {
      this.updateState({ ...this.state, claude })
    }
  }

  /** Usage windows a native chat's own Claude process reports, kept only while its account is selected. */
  bindClaudeRateLimits(
    home: string,
    accountId: string
  ): (event: ClaudeStatusLineRateLimits) => void {
    return (event) => {
      const selected = this.claudeAuthSnapshot?.readingAccount
      if (!selected || selected.accountId === accountId) {
        this.ingestLiveClaudeRateLimits({ ...event, configDir: home })
      }
    }
  }

  private async captureClaudeAuthSnapshot(): Promise<void> {
    const resolver = this.claudeAuthPreparationResolver
    if (!resolver) {
      return
    }
    const generation = ++this.claudeSnapshotGeneration
    const target = this.claudeFetchTarget
    try {
      const preparation = await resolver(target)
      if (generation !== this.claudeSnapshotGeneration) {
        return
      }
      this.claudeAuthSnapshot = {
        configDir: normalizeClaudeConfigDir(preparation.envPatch.CLAUDE_CONFIG_DIR),
        provenance: preparation.provenance ?? 'system',
        ...(preparation.readingAccount ? { readingAccount: preparation.readingAccount } : {})
      }
    } catch (error) {
      console.warn('[rate-limits] could not resolve the Claude auth snapshot:', error)
    }
  }

  private updateState(next: InternalRateLimitState): void {
    this.state = next
    this.pushToRenderer()
  }

  private pushToRenderer(): void {
    this.usageRevision += 1
    const state = this.snapshotState()
    for (const listener of this.stateListeners) {
      try {
        listener({ rateLimits: state, usageRevision: this.usageRevision })
      } catch (error) {
        // One failing listener must not stop the others.
        console.warn('[rate-limits] usage listener failed:', error)
      }
    }
    if (!this.mainWindow || this.mainWindow.isDestroyed()) {
      return
    }
    if (this.publishToWindows) {
      this.publishToWindows(state)
      return
    }
    this.mainWindow.webContents.send('rateLimits:update', state)
  }
}
