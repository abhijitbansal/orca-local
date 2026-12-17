import {
  applySessionSearchSettingsChange,
  installChildSessionSearchService
} from '../../ai-vault-search/session-search-enablement'
import { resolveTuiAgentLaunchEnv } from '../../../shared/agent-launch/choices/tui-agent-launch-defaults'
import { LOCAL_EXECUTION_HOST_ID } from '../../../shared/execution-host/execution-host'
import { sessionSearchScopeCatalogFromStore } from '../../ai-vault-search/scope/session-search-store-scope-catalog'
import { getCanonicalUserDataPath } from '../../persistence/loading-store/user-data-path'
import type { OrcaRuntimeService } from '../../runtime/orca-runtime'
import { setWindowOwnershipReader } from '../../runtime/window-ownership/window-ownership-reader'
import { clearProviderPtyState } from '../../ipc/pty/provider/state-cleanup'
import { agentHookServer } from '../../agent-hooks/server/agent-hook-server'
import { toAgentStatusIpcPayload } from '../../agent-hooks/server/server-status-identity'
import { loadAgentSessionClaimSigner } from '../../runtime/agent-session/ownership/agent-session-claim-identity'
import { getProfileUserDataPath } from '../../orca-profiles/profile-storage-paths'
import type { Store } from '../../persistence/loading-store/store'
import type { StatsCollector } from '../../stats/collector'
import type { DesktopCore } from '../../core-desktop/desktop-core'
import { getDaemonProvider } from '../../daemon/providers/lifecycle/daemon-provider-state'
import { codexStructuredLaunchHomeResolvers } from '../agent-accounts/codex-launch-preparation'
import { recordObservedAgentStatusPaneIdentity } from '../../runtime/terminal/identity/agent-status-observed-pane-identity'
import { bindTerminalPaneStatusLifecycle } from '../../ipc/pty/pane/terminal-pane-status-lifecycle'
import { installLegacyJournalRetirementReporting } from '../../native-chat/agent-session-journal/journal-legacy-retirement-reporting'
import type { RuntimeDesktopHostPorts } from '../../backend/runtime-desktop-host-ports'
import {
  attachSharedRuntimeHostPorts,
  bindSharedRuntimeAgentHooks,
  createSharedOrcaRuntime
} from '../../backend/shared-runtime-construction'

export type DesktopRuntimeServiceDeps = {
  store: Store
  stats: StatsCollector
  userDataPath: string
  isPackaged: boolean
  servedOrcaProfileId: string | undefined
  desktopHost: RuntimeDesktopHostPorts
  registerCleanup: (cleanup: () => void) => void
}

export function initializeMainProcessRuntime(
  core: DesktopCore,
  deps: DesktopRuntimeServiceDeps
): OrcaRuntimeService {
  const { store, stats } = deps
  // Desktop and headless serve alike: whichever runs the profile's cleanup reports through here.
  installLegacyJournalRetirementReporting()
  // Process-scope subscription covers desktop, headless serve and fleet status.
  const { runtime, observedPaneIdentities } = createSharedOrcaRuntime({
    store,
    stats,
    agentSessionClaimSigner: loadAgentSessionClaimSigner(
      getProfileUserDataPath(),
      getProfileUserDataPath()
    ),
    agentHookServer,
    attestAgentHookCompatibilityAuthority: true,
    servedOrcaProfileId: deps.servedOrcaProfileId,
    skillTransactionRecovery: core.skillTransactionRecovery,
    // Paired/local settings writes must reconcile the scanner child through the same path.
    applySessionSearchSettings: applySessionSearchSettingsChange,
    desktopHost: deps.desktopHost,
    ptyHost: {
      onPtyStopped: clearProviderPtyState,
      canRecoverPersistentLocalPtys: () => getDaemonProvider() !== null
    },
    accounts: {
      prepareClaudeAuth: (target) => core.claudeRuntimeAuth!.prepareForClaudeLaunch(target),
      // Provide managed Codex homes here for desktop and headless session discovery; core IPC registration is window-only.
      getAdditionalAiVaultCodexHomePaths: () =>
        core.codexRuntimeHome?.getHostCodexHomePathsForSessionDiscovery() ?? [],
      // Adoption passes its native system home as a second argument; forward it or the
      // preparation would silently fall back to the settings-resolved source home.
      prepareAiVaultSessionResume: async (request, nativeSystemHomePath?: string) => {
        const [
          { codexAiVaultSessionResumePreparation },
          { resolveHostCodexSessionSourceHome },
          { prepareCodexPinnedLaunchHome }
        ] = await Promise.all([
          import('../../codex/history/resume/codex-ai-vault-session-resume'),
          import('../../codex/history/rollouts/codex-session-source-home'),
          import('../agent-accounts/codex-session-resume-launch')
        ])
        return codexAiVaultSessionResumePreparation(() => ({
          runtimeHome: core.codexRuntimeHome,
          systemCodexHomePath: resolveHostCodexSessionSourceHome(store.getSettings()),
          preparePinnedLaunchHome: (home) => prepareCodexPinnedLaunchHome(home)
        }))(request, nativeSystemHomePath)
      },
      ...codexStructuredLaunchHomeResolvers,
      prepareCodexCatalogProbeHome: (homePath) =>
        core.codexRuntimeHome?.prepareHostCodexHomeForReadOnlyAppServer(
          homePath,
          resolveTuiAgentLaunchEnv('codex', store.getSettings())
        )
    }
  })
  // Both desktop and headless serve own a host-local search service.
  const sessionSearch = installChildSessionSearchService({
    dataRoot: getCanonicalUserDataPath(),
    getSettings: () => store.getSettings(),
    // Read the host catalog per search so added repos/renamed workspaces are immediately in scope.
    getScopeCatalog: () => sessionSearchScopeCatalogFromStore(store, LOCAL_EXECUTION_HOST_ID)
  })
  deps.registerCleanup(() => sessionSearch?.dispose())
  bindTerminalPaneStatusLifecycle(runtime, store)
  core.runtime = runtime
  // Wire the single ownership reader at runtime creation so desktop, serve, and no-profile paths never run unwired (N1).
  setWindowOwnershipReader(runtime.windowOwnership)
  deps.registerCleanup(() => setWindowOwnershipReader(null))
  runtime.attachAgentStatusStore(agentHookServer)
  agentHookServer.subscribeEnrichedStatus((enriched) =>
    recordObservedAgentStatusPaneIdentity(observedPaneIdentities, enriched, runtime)
  )
  bindSharedRuntimeAgentHooks(runtime, agentHookServer, observedPaneIdentities)
  // Main records pane resume state from accepted status.
  agentHookServer.subscribeEnrichedStatus((enriched) =>
    runtime.recordHookStatusResume(toAgentStatusIpcPayload(enriched))
  )
  agentHookServer.subscribePaneStatusClear((clear) => runtime.forgetHookStatusResume(clear))
  agentHookServer.subscribeStatusDrop((paneKey) => runtime.forgetHookStatusResume({ paneKey }))
  attachSharedRuntimeHostPorts(runtime, {
    desktopHost: deps.desktopHost
  })
  runtime.startupWorkerAuthority.begin()
  return runtime
}

export function configureRuntimeServices(
  core: DesktopCore,
  runtime: OrcaRuntimeService,
  { store }: Pick<DesktopRuntimeServiceDeps, 'store' | 'userDataPath' | 'isPackaged'>
): void {
  const claudeAccounts = core.claudeAccounts
  const codexAccounts = core.codexAccounts
  const rateLimits = core.rateLimits
  if (!claudeAccounts || !codexAccounts || !rateLimits) {
    throw new Error('Account services must be initialized before runtime wiring')
  }
  runtime.setAccountServices({ claudeAccounts, codexAccounts, rateLimits })
  runtime.setCommitMessageAgentEnvironmentResolvers({
    // Resolve every Codex launch through runtime-home, including default-account hooks/auth.
    prepareForCodexLaunch: async (target) => {
      const { prepareCodexRuntimeHomeForLaunch } =
        await import('../agent-accounts/codex-launch-preparation')
      return prepareCodexRuntimeHomeForLaunch(target)
    },
    prepareForClaudeLaunch: (target) => core.claudeRuntimeAuth!.prepareForClaudeLaunch(target),
    resolveBaseEnvironment: async () => {
      const { resolveHostAgentBaseEnvironment } =
        await import('../../runtime/agent-session/environment/structured-agent-shell-environment')
      return resolveHostAgentBaseEnvironment(store.getSettings())
    }
  })
}
