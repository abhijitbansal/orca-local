import { createDesktopCodexSessionMigration } from '../../codex/history/backfill/desktop-codex-session-migration'
import { RateLimitService } from '../../rate-limits/service/rate-limit-service'
import { CodexRuntimeHomeService } from '../../codex-accounts/runtime-home-service'
import { CodexAccountService } from '../../codex-accounts/service'
import { ClaudeRuntimeAuthService } from '../../claude-accounts/runtime-auth-service'
import { ClaudeAccountService } from '../../claude-accounts/service'
import { KeybindingService } from '../../keybindings/keybinding-service'
import { getUnavailableKeybindingActionIds } from '../../../shared/keybindings/keybinding-feature-gates'
import { agentHookServer } from '../../agent-hooks/server/agent-hook-server'
import { setAgentBrowserUseEnabledResolver } from '../../browser/browser-team-policy'
import { browserManager } from '../../browser/guest-lifecycle/manager/browser-manager'
import type { DesktopCore } from '../../core-desktop/desktop-core'
import type { Store } from '../../persistence/loading-store/store'
import { areFloatingWorkspaceShortcutsActive } from '../../../shared/settings/floating-workspace-cohort'
import { getInitialCodexRateLimitTarget } from '../../rate-limits/providers/codex/codex-rate-limit-target'
import { getInitialClaudeRateLimitTarget } from '../../rate-limits/providers/claude/claude-rate-limit-target'
import { installProviderAccountCatalogWarmup } from '../../providers/accounts/provider-account-catalog-warmup'
import { createAccountRuntimeTargetSettingsSync } from '../../rate-limits/service/account-runtime-target-sync'

export type DesktopAccountServiceDeps = {
  store: Store
  homePath: string
  isQuitting: () => boolean
  openExternal: (url: string) => Promise<void>
}

export async function initializeMainProcessAccountServices(
  core: DesktopCore,
  { store, homePath, isQuitting }: DesktopAccountServiceDeps
): Promise<void> {
  if (!core.claudeUsage || !core.codexUsage) {
    throw new Error('Usage stores must be initialized before account services')
  }
  core.codexSessionMigration = createDesktopCodexSessionMigration(
    store,
    () => core.codexRuntimeHome,
    isQuitting
  )
  const rateLimits = new RateLimitService()
  const codexRuntimeHome = new CodexRuntimeHomeService(store)
  const claudeRuntimeAuth = new ClaudeRuntimeAuthService(store)
  core.rateLimits = rateLimits
  core.codexRuntimeHome = codexRuntimeHome
  // Saving the field rewrites it even unchanged; only a new host folder or sharing switch counts.
  const importSetting = (): string =>
    `${store.getSettings().codexSessionSourceHome?.host ?? ''}\0${store.getSettings().codexShareHistoryAcrossAccounts}`
  let lastImportSetting = importSetting()
  store.onSettingsChanged(() => {
    const next = importSetting()
    if (next !== lastImportSetting) {
      lastImportSetting = next
      codexRuntimeHome.importCodexHistoryInBackground({ settingChanged: true })
    }
  })
  core.codexAccounts = new CodexAccountService(store, rateLimits, codexRuntimeHome, {
    onHostSystemDefaultSelected: core.codexSessionMigration.requestRun
  })
  core.claudeRuntimeAuth = claudeRuntimeAuth
  core.claudeAccounts = new ClaudeAccountService(store, rateLimits, claudeRuntimeAuth)
  // Defer shared-home migration; compatibility launches re-arm non-destructive scans for new rollouts (#4444, #8612, #12480).
  core.codexSessionMigration.scheduleInitialRun()
  installProviderAccountCatalogWarmup(store)
  rateLimits.setCodexFetchTarget(getInitialCodexRateLimitTarget(store.getSettings()))
  rateLimits.setClaudeFetchTarget(getInitialClaudeRateLimitTarget(store.getSettings()))
  const syncAccountRuntimeTargets = createAccountRuntimeTargetSettingsSync(
    rateLimits,
    store.getSettings()
  )
  store.onSettingsChanged((updates, settings) => {
    // Why: auto is a live policy; retarget only providers whose settings-derived runtime changed.
    void syncAccountRuntimeTargets(updates, settings).catch((error) =>
      console.warn('[rate-limits] Failed to apply account runtime target:', error)
    )
  })
  rateLimits.setClaudeAuthPreparationResolver((target) =>
    claudeRuntimeAuth.prepareForRateLimitFetch(target)
  )
  // Why: live Claude sessions stream usage windows through their statusLine command; feeding them here avoids OAuth usage-endpoint polling (and its 429s).
  agentHookServer.setClaudeStatusLineListener((event) => {
    rateLimits.ingestLiveClaudeRateLimits(event)
  })
  core.keybindings = new KeybindingService({
    homePath,
    getLegacyOverrides: () => store.getSettings().keybindings,
    legacyTabSwitchDefaults: store.getSettings().tabSwitchKeybindingSeed === 'legacy',
    legacySearchDefaults:
      (process.platform === 'darwin'
        ? store.getSettings().searchKeybindingSeed
        : store.getSettings().nonMacSearchKeybindingSeed) === 'legacy',
    getFloatingWorkspaceShortcutsActive: () =>
      areFloatingWorkspaceShortcutsActive(store.getSettings()),
    getUnavailableActionIds: () => getUnavailableKeybindingActionIds(store.getSettings())
  })
  // Map first, then the predicate committed with it, so guests never pair a stale map with it.
  browserManager.setSettingsResolver(() => ({
    keybindings: core.keybindings?.getOverrides(),
    floatingWorkspaceShortcutsActive: core.keybindings?.committedFloatingWorkspaceShortcutsActive()
  }))
  setAgentBrowserUseEnabledResolver(() => store.getSettings().agentBrowserUseEnabled !== false)
}
