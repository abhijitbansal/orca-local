// Keep Electron imports out: both desktop and orcad bundle these account services.
import { setAntigravityAccountSwitchingEnabled } from '../../antigravity/native-account-host'
import { getClaudeAgentViewService } from '../../claude/agent-view/agent-view-service'
import type { Store } from '../../persistence/loading-store/store'
import { RateLimitService } from '../../rate-limits/service/rate-limit-service'
import { CodexRuntimeHomeService } from '../../codex-accounts/runtime-home-service'
import { CodexAccountService } from '../../codex-accounts/service'
import { ClaudeRuntimeAuthService } from '../../claude-accounts/runtime-auth-service'
import { ClaudeAccountService } from '../../claude-accounts/service'
import { getInitialCodexRateLimitTarget } from '../../rate-limits/providers/codex/codex-rate-limit-target'
import { getInitialClaudeRateLimitTarget } from '../../rate-limits/providers/claude/claude-rate-limit-target'
import { resolveLocalAccountUsageTarget } from '../../../shared/agent-accounts/local-account-runtime'
import { createAccountRuntimeTargetSettingsSync } from '../../rate-limits/service/account-runtime-target-sync'
import type { ClaudeStatusLineRateLimits } from '../../../shared/agent-usage/rate-limits/claude-statusline-rate-limits'
import { getStructuredAgentSessionHost } from '../../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { AGY_HOST_SELECTION } from '../../antigravity/agy-account-selection'

export type ProviderAccountServices = {
  rateLimits: RateLimitService
  codexRuntimeHome: CodexRuntimeHomeService
  codexAccounts: CodexAccountService
  claudeRuntimeAuth: ClaudeRuntimeAuthService
  claudeAccounts: ClaudeAccountService
}

export function createProviderAccountServices(
  store: Store,
  options: {
    codexAccountLifecycle?: ConstructorParameters<typeof CodexAccountService>[3]
    setClaudeStatusLineListener: (listener: (event: ClaudeStatusLineRateLimits) => void) => void
  }
): ProviderAccountServices {
  const agentView = getClaudeAgentViewService()
  void agentView.reconcile(store.getSettings())
  const rateLimits = new RateLimitService()
  const accountSwitchingEnabled = () => true
  setAntigravityAccountSwitchingEnabled(accountSwitchingEnabled)
  const codexRuntimeHome = new CodexRuntimeHomeService(store)
  const codexAccounts = new CodexAccountService(
    store,
    rateLimits,
    codexRuntimeHome,
    options.codexAccountLifecycle
  )
  const claudeRuntimeAuth = new ClaudeRuntimeAuthService(store)
  const claudeAccounts = new ClaudeAccountService(store, rateLimits, claudeRuntimeAuth)
  // Chats' agents (a bot's too) keep the account they launched with: idle ones restart on the new one.
  claudeAccounts.onSelectionApplied((committed) => {
    void import('../../native-chat/agent-session-wire/host/structured-agent-session-account-switch')
      .then(({ releaseIdleChatsOnOtherAccount }) =>
        releaseIdleChatsOnOtherAccount(getStructuredAgentSessionHost(), 'claude', committed)
      )
      .catch((error: unknown) => {
        console.warn('[accounts] Failed to release idle chats after Claude account switch:', error)
      })
  })
  // agy's saved accounts swap its one login, which a chat's running agy keeps: same as above, and
  // a chat still running a turn on the previous account says so.
  AGY_HOST_SELECTION.onChanged((committed) => {
    void import('../../native-chat/agent-session-wire/host/structured-agent-session-saved-account-switch')
      .then(({ moveChatsToSelectedAccount }) =>
        moveChatsToSelectedAccount(
          getStructuredAgentSessionHost(),
          'antigravity',
          AGY_HOST_SELECTION,
          committed
        )
      )
      .catch((error: unknown) => {
        console.warn('[accounts] Failed to move chats after Antigravity account switch:', error)
      })
  })
  AGY_HOST_SELECTION.onChatNotMoved((chat) => {
    void import('../../native-chat/agent-session-wire/host/structured-agent-session-saved-account-switch')
      .then(({ noteChatNotMovedToAccount }) =>
        noteChatNotMovedToAccount(getStructuredAgentSessionHost(), {
          ...chat,
          to: AGY_HOST_SELECTION.label(chat.to) ?? 'the selected account'
        })
      )
      .catch((error: unknown) => {
        console.warn('[accounts] Failed to note unmoved chat after account switch:', error)
      })
  })
  rateLimits.setCodexFetchTarget(getInitialCodexRateLimitTarget(store.getSettings()))
  rateLimits.setAntigravityFetchTarget(resolveLocalAccountUsageTarget(store.getSettings()))
  rateLimits.setClaudeFetchTarget(getInitialClaudeRateLimitTarget(store.getSettings()))
  const syncAccountRuntimeTargets = createAccountRuntimeTargetSettingsSync(
    rateLimits,
    store.getSettings()
  )
  store.onSettingsChanged((updates, settings) => {
    void agentView.reconcile(settings)
    // Auto runtime selection remains live as provider settings change.
    void syncAccountRuntimeTargets(updates, settings).catch((error) =>
      console.warn('[rate-limits] Failed to apply account runtime target:', error)
    )
  })
  rateLimits.setClaudeAuthPreparationResolver((target) =>
    claudeRuntimeAuth.prepareForRateLimitFetch(target)
  )
  // Local-only: the statusLine feed from running Claude sessions is the only usage source. No vendor is polled,
  // so saved API keys, cookies and tokens are never read for usage.
  options.setClaudeStatusLineListener((event) => {
    rateLimits.ingestLiveClaudeRateLimits(event)
  })
  return { rateLimits, codexRuntimeHome, codexAccounts, claudeRuntimeAuth, claudeAccounts }
}
