import type { ClaudeAccountSwitchRunningSessions } from '../../../../shared/agent-accounts/claude/claude-account-switch-settings'
import type { ClaudeAccountService } from '../../../claude-accounts/service'
import { hasAppEnvironment } from '../../../../shared/app-lifecycle/app-environment'
import { getManagedDataAccountService } from '../../../managed-data-accounts/service'
import type { CodexAccountService } from '../../../codex-accounts/service'
import type { CodexAccountSelectionTarget } from '../../../../shared/agent-accounts/codex/codex-selection-lane'
import type { RateLimitService } from '../../../rate-limits/service/rate-limit-service'
import type {
  ClaudeAccountSelectedHandler,
  ClaudeAccountSelectResult,
  ClaudeAccountSignIn,
  ClaudeRateLimitAccountsState,
  ClaudeSignInRequest,
  CodexRateLimitAccountsState,
  ManagedDataAccountProvider,
  ManagedDataAccountsState
} from '../../../../shared/agent-accounts/managed-account-types'
import type { RateLimitState } from '../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { CommitMessageAgentEnvironmentResolvers } from '../../../text-generation/execution/commit-message-agent-environment'
import type {
  HostAccountSignInChannel,
  HostAccountSignInProvider,
  HostAccountSignInStatus
} from '../../../../shared/agent-accounts/host-account-sign-in-types'
import {
  getClaudeSelectionTargetForAccount,
  getSelectedClaudeAccountIdInState,
  type ClaudeAccountSelectionTarget
} from '../../../claude-accounts/selection/runtime-selection'
import {
  ACCOUNTS_MANAGED_BY_DESKTOP_ERROR_CODE,
  hostAccountsManagedByDesktopMessage,
  type HostAccountLaunchEnv
} from '../../../../shared/agent-launch/startup/host-account-launch-env'
import type { HostClaudeProfileRefresh } from './host-claude-profile-refresh'
import { HostAccountLaunchEnvState } from './host-account-launch-env-state'
import type { ManagedAccountNameProvider } from '../../../../shared/agent-accounts/managed-account-display-names'

export type RuntimeAccountServices = {
  claudeAccounts: ClaudeAccountService
  codexAccounts: CodexAccountService
  rateLimits: RateLimitService
}

export type AccountsSnapshot = Partial<
  Record<ManagedDataAccountProvider, ManagedDataAccountsState>
> & {
  claude: ClaudeRateLimitAccountsState
  codex: CodexRateLimitAccountsState
  rateLimits: RateLimitState
}

export class RuntimeAccountController {
  private services: RuntimeAccountServices | null = null
  private commitMessageAgentEnvironment: CommitMessageAgentEnvironmentResolvers | null = null
  private readonly hostAccounts = new HostAccountLaunchEnvState(() => this.services !== null)

  constructor(
    private readonly onClaudeAccountSelected: ClaudeAccountSelectedHandler = async () => undefined
  ) {}

  setServices(services: RuntimeAccountServices): void {
    this.services = services
  }

  setCommitMessageAgentEnvironment(resolvers: CommitMessageAgentEnvironmentResolvers): void {
    this.commitMessageAgentEnvironment = resolvers
  }

  getCommitMessageAgentEnvironment(): CommitMessageAgentEnvironmentResolvers | undefined {
    return this.commitMessageAgentEnvironment ?? this.hostAccounts.commitMessageAgentEnvironment()
  }

  /** Refused where this host has account services of its own: they already decide every launch. */
  setHostLaunchEnv(launchEnv: HostAccountLaunchEnv): void {
    this.hostAccounts.setHostLaunchEnv(launchEnv)
  }

  /** orcad's store: starts from the last pushed env, so launches before a reconnect keep it. */
  restoreHostLaunchEnv(
    saved: HostAccountLaunchEnv | null,
    persist: (launchEnv: HostAccountLaunchEnv) => void,
    options: { expectDesktopPush?: boolean; refreshClaudeProfile?: HostClaudeProfileRefresh } = {}
  ): void {
    this.hostAccounts.restoreHostLaunchEnv(saved, persist, options)
  }

  /** Before a launch for `agent` this host starts: the first account push, then a Claude refresh. */
  prepareHostAgentLaunch(agent: string | null | undefined): Promise<void> {
    return this.hostAccounts.prepareHostAgentLaunch(agent)
  }

  /** The desktop-selected account env for a process `agent` starts here; empty when none. */
  hostLaunchEnvFor(agent: string | null | undefined): Readonly<Record<string, string>> {
    return this.hostAccounts.hostLaunchEnvFor(agent)
  }

  /** Null where the desktop that owns this host's accounts polls usage instead (a WSL host). */
  usageRateLimits(): RateLimitService | null {
    return this.services?.rateLimits ?? null
  }

  /** Refuses where no poller would read a saved key, so a save is never reported for nothing. */
  requireUsageRateLimits(): RateLimitService {
    return this.requireServices().rateLimits
  }

  getClaudeConfigDirectory(target: ClaudeAccountSelectionTarget): string | null {
    return this.services?.claudeAccounts.getRuntimeConfigDir(target) ?? null
  }

  getClaudeAccountsSnapshot(): ClaudeRateLimitAccountsState {
    return this.requireServices().claudeAccounts.listAccounts()
  }

  /** Undefined on a host whose desktop manages its Claude accounts. */
  async readClaudeAccountsAsync() {
    return this.services?.claudeAccounts.listAccountsAsync()
  }

  async getSnapshot(): Promise<AccountsSnapshot> {
    const { claudeAccounts, codexAccounts, rateLimits } = this.requireServices()
    return {
      ...this.dataAccountsSnapshot(),
      claude: await claudeAccounts.listAccountsAsync(),
      codex: await codexAccounts.listAccounts(),
      rateLimits: await rateLimits.getState()
    }
  }

  dataAccountsSnapshot(): Partial<Record<ManagedDataAccountProvider, ManagedDataAccountsState>> {
    if (!hasAppEnvironment()) {
      return {}
    }
    const service = getManagedDataAccountService()
    return { opencode: service.list('opencode'), devin: service.list('devin') }
  }

  addDataFromHome(
    provider: ManagedDataAccountProvider,
    sourceDataHome: string,
    label: string
  ): Promise<ManagedDataAccountsState> {
    return getManagedDataAccountService().add(provider, sourceDataHome, label)
  }

  selectData(
    provider: ManagedDataAccountProvider,
    accountId: string | null
  ): Promise<ManagedDataAccountsState> {
    return getManagedDataAccountService().select(provider, accountId)
  }

  removeData(
    provider: ManagedDataAccountProvider,
    accountId: string
  ): Promise<ManagedDataAccountsState> {
    return getManagedDataAccountService().remove(provider, accountId)
  }

  /** Desktop switches go through IPC and handle their own sessions; this path moves the others. */
  async selectClaude(
    accountId: string | null,
    options: {
      movesRunningSessions?: true
      runningSessions?: ClaudeAccountSwitchRunningSessions
      answersAsk?: true
      answersAskId?: string
    } = {}
  ): Promise<ClaudeAccountSelectResult> {
    const { claudeAccounts } = this.requireServices()
    if (options.movesRunningSessions) {
      return claudeAccounts.selectAccount(accountId)
    }
    const before = claudeAccounts.listAccounts()
    // An answer to Ask selects nothing, so it can never undo a later switch.
    const after = options.answersAsk
      ? await claudeAccounts.withSystemDefaultSignInStatus(before)
      : await claudeAccounts.selectAccount(accountId)
    const account = before.accounts.find((candidate) => candidate.id === accountId)
    const target: ClaudeAccountSelectionTarget = account
      ? getClaudeSelectionTargetForAccount(account)
      : { runtime: 'host' }
    const runningSessions = await this.onClaudeAccountSelected({
      target,
      before: { state: before, accountId: getSelectedClaudeAccountIdInState(before, target) },
      after: { state: after, accountId: getSelectedClaudeAccountIdInState(after, target) },
      ...(options.runningSessions ? { runningSessions: options.runningSessions } : {}),
      ...(options.answersAsk ? { answersAskFor: accountId } : {}),
      ...(options.answersAsk && options.answersAskId ? { answersAskId: options.answersAskId } : {})
    })
    return runningSessions ? { ...after, runningSessions } : after
  }

  selectCodex(accountId: string | null): Promise<CodexRateLimitAccountsState> {
    return this.requireServices().codexAccounts.selectAccount(accountId)
  }

  hostAccountSelection(provider: 'claude' | 'codex') {
    return provider === 'claude' ? this.services?.claudeAccounts : this.services?.codexAccounts
  }

  selectCodexForTarget(
    accountId: string | null,
    target: CodexAccountSelectionTarget
  ): Promise<CodexRateLimitAccountsState> {
    return this.requireServices().codexAccounts.selectAccountForTarget(accountId, target)
  }

  removeClaude(accountId: string): Promise<ClaudeRateLimitAccountsState> {
    return this.requireServices().claudeAccounts.removeAccount(accountId)
  }

  beginClaudeSignIn(request: ClaudeSignInRequest): Promise<ClaudeAccountSignIn> {
    return this.requireServices().claudeAccounts.beginSignIn(request)
  }

  finishClaudeSignIn(
    signIn: Omit<ClaudeAccountSignIn, 'configDir'>
  ): Promise<ClaudeRateLimitAccountsState> {
    return this.requireServices().claudeAccounts.finishSignIn(signIn)
  }

  cancelClaudeSignIn(signIn: Omit<ClaudeAccountSignIn, 'configDir'>): Promise<void> {
    return this.requireServices().claudeAccounts.cancelSignIn(signIn)
  }

  /** Adds, or re-authenticates `accountId`, a host account whose login a client on another device finishes. */
  async runHostSignIn(
    provider: HostAccountSignInProvider,
    channel: HostAccountSignInChannel,
    accountId?: string
  ): Promise<Pick<HostAccountSignInStatus, 'claude' | 'codex'>> {
    const { claudeAccounts, codexAccounts } = this.requireServices()
    return provider === 'claude'
      ? { claude: await claudeAccounts.signInWithPastedCode(channel, accountId) }
      : { codex: await codexAccounts.signInWithDeviceCode(channel, accountId) }
  }

  removeCodex(accountId: string): Promise<CodexRateLimitAccountsState> {
    return this.requireServices().codexAccounts.removeAccount(accountId)
  }

  renameAccount(provider: ManagedAccountNameProvider, id: string, name: string | null) {
    const { claudeAccounts, codexAccounts } = this.requireServices()
    return provider === 'claude'
      ? claudeAccounts.withSystemDefaultSignInStatus(claudeAccounts.renameAccount(id, name))
      : codexAccounts.renameAccount(id, name)
  }

  addCodexFromHome(
    sourceHome: string,
    target?: { runtime?: 'host' | 'wsl'; wslDistro?: string | null }
  ): Promise<CodexRateLimitAccountsState> {
    return this.requireServices().codexAccounts.addAccountFromHome(sourceHome, target)
  }

  onChanged(listener: (snapshot: AccountsSnapshot) => void): () => void {
    const services = this.requireServices()
    const publish = async (rateLimits: RateLimitState | Promise<RateLimitState>): Promise<void> => {
      try {
        listener({
          ...this.dataAccountsSnapshot(),
          claude: services.claudeAccounts.listAccounts(),
          codex: await services.codexAccounts.listAccounts(),
          rateLimits: await rateLimits
        })
      } catch (error) {
        console.warn('[accounts] Failed to publish account snapshot', error)
      }
    }
    const unsubscribeUsage = services.rateLimits.onStateChange(({ rateLimits }) => {
      void publish(rateLimits)
    })
    // A rename changes no usage, so without this other clients would show the old name.
    const unsubscribeRenames = [services.claudeAccounts, services.codexAccounts].map((accounts) =>
      accounts.onAccountRenamed(() => void publish(services.rateLimits.getState()))
    )
    return () => {
      unsubscribeUsage()
      unsubscribeRenames.forEach((unsubscribe) => unsubscribe())
    }
  }

  private requireServices(): RuntimeAccountServices {
    if (!this.services) {
      throw this.hostAccounts.current
        ? Object.assign(
            new Error(hostAccountsManagedByDesktopMessage(this.hostAccounts.current.wslDistro)),
            { code: ACCOUNTS_MANAGED_BY_DESKTOP_ERROR_CODE }
          )
        : new Error('Account services are not configured on this runtime')
    }
    return this.services
  }
}
