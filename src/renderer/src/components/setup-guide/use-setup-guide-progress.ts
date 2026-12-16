import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useOrcaTeamFeatureBlocked } from '@/lib/orca-team-policy'
import { ORCA_CLOUD_TEAM_POLICY_FLAGS } from '../../../../shared/orca-profiles/orca-cloud-team-policy'
import { isGitRepoKind } from '../../../../shared/repository/repo-kind'
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  COMPUTER_USE_SKILL_NAME,
  ORCA_CLI_SKILL_NAME,
  ORCHESTRATION_SKILL_NAME
} from '@/lib/skills/installation/agent-feature-skill-names'
import {
  GLOBAL_AGENT_SKILL_SOURCE_KINDS,
  useInstalledAgentSkill
} from '@/hooks/skills/discovery/useInstalledAgentSkills'
import { useOnboardingSkillRuntime } from '@/hooks/skills/runtime/use-onboarding-skill-runtime'
import { getSetupGuideProgressSnapshot } from '../feature-wall/setup/feature-wall-setup-progress'
import type { FeatureWallSetupProgress } from '../feature-wall/setup/feature-wall-setup-progress'
import { useSetupGuideBrowserMilestoneProgress } from './setup-guide-browser-milestone-progress'
import {
  getCurrentSetupScriptProbeState,
  getSetupGuideProgressReady,
  getSetupScriptProbeSignature
} from './setup-guide-progress-readiness'
import { useSetupGuideComputerUsePermissions } from './setup-guide-computer-use-permissions'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'
import {
  ensureSetupScriptProbe,
  readSetupScriptProbeCache,
  subscribeSetupScriptProbeCache
} from './setup-script-probe-cache'

const SETUP_SCRIPT_PROBE_SETTLE_TIMEOUT_MS = 15_000

function orderGitReposForProbe(repos: readonly Repo[], activeRepoId: string | null): Repo[] {
  const gitRepos = repos.filter(isGitRepoKind)
  const activeRepo = activeRepoId
    ? (gitRepos.find((repo) => repo.id === activeRepoId) ?? null)
    : null
  return activeRepo
    ? [activeRepo, ...gitRepos.filter((repo) => repo.id !== activeRepo.id)]
    : gitRepos
}

export function useSetupGuideProgress(
  shouldRefreshCoreState: boolean,
  orchestrationSkillInstalled: boolean,
  browserUseSkillInstalled: boolean
): FeatureWallSetupProgress {
  const settings = useAppStoreKey('settings')
  const featureInteractions = useAppStoreKey('featureInteractions')
  const worktreesByRepo = useAppStore((s) => selectWorktreesByRepo(s))
  const activeSkillRuntime = useOnboardingSkillRuntime()
  const repos = useAppStoreKey('repos')
  const setupScriptProbe = useSyncExternalStore(
    subscribeSetupScriptProbeCache,
    readSetupScriptProbeCache,
    readSetupScriptProbeCache
  )
  const computerUseBlocked = useOrcaTeamFeatureBlocked(ORCA_CLOUD_TEAM_POLICY_FLAGS.computerUse)
  const browserUseBlocked = useOrcaTeamFeatureBlocked(ORCA_CLOUD_TEAM_POLICY_FLAGS.browserUse)
  const skillOptions = {
    enabled: shouldRefreshCoreState && activeSkillRuntime.enabled,
    discoveryTarget: activeSkillRuntime.discoveryTarget,
    runtimeTarget: activeSkillRuntime.discoveryRuntimeTarget,
    agent: activeSkillRuntime.agent,
    sourceKinds: GLOBAL_AGENT_SKILL_SOURCE_KINDS
  }
  const { installed: detectedBrowserUseSkillInstalled, loading: detectedBrowserUseSkillLoading } =
    useInstalledAgentSkill(ORCA_CLI_SKILL_NAME, {
      ...skillOptions,
      enabled: skillOptions.enabled && !browserUseBlocked
    })
  const { installed: computerUseSkillInstalled, loading: computerUseSkillLoading } =
    useInstalledAgentSkill(COMPUTER_USE_SKILL_NAME, {
      ...skillOptions,
      enabled: skillOptions.enabled && !computerUseBlocked
    })
  const {
    installed: detectedOrchestrationSkillInstalled,
    loading: detectedOrchestrationSkillLoading
  } = useInstalledAgentSkill(ORCHESTRATION_SKILL_NAME, skillOptions)

  const gitRepos = useMemo(() => repos.filter(isGitRepoKind), [repos])

  const setupScriptProbeSignature = useMemo(
    () => getSetupScriptProbeSignature(settings, gitRepos),
    [gitRepos, settings]
  )

  useEffect(() => {
    if (!shouldRefreshCoreState || setupScriptProbeSignature === null) {
      return
    }
    const { repos: latestRepos, activeRepoId } = useAppStore.getState()
    // Single-flight absorbs simultaneous consumer mounts; later mounts (e.g. opening the modal) refresh stale results.
    ensureSetupScriptProbe(
      setupScriptProbeSignature,
      orderGitReposForProbe(latestRepos, activeRepoId),
      SETUP_SCRIPT_PROBE_SETTLE_TIMEOUT_MS,
      { refresh: true }
    )
  }, [setupScriptProbeSignature, shouldRefreshCoreState])

  const shouldReadComputerUsePermissions =
    shouldRefreshCoreState && !computerUseBlocked && computerUseSkillInstalled
  const {
    ready: computerUsePermissionsReady,
    checked: computerUsePermissionStatusChecked,
    unavailable: computerUseUnavailable
  } = useSetupGuideComputerUsePermissions(shouldReadComputerUsePermissions)

  const gitRepoCount = gitRepos.length
  const currentSetupScriptProbe = getCurrentSetupScriptProbeState(
    setupScriptProbe,
    setupScriptProbeSignature
  )
  const ready = getSetupGuideProgressReady({
    refreshEnabled: shouldRefreshCoreState,
    settingsLoaded: settings !== null,
    preflightStatusChecked: true,
    linearStatusChecked: true,
    jiraStatusChecked: true,
    browserUseSkillDiscoveryLoading: !browserUseBlocked && detectedBrowserUseSkillLoading,
    computerUseSkillDiscoveryLoading: !computerUseBlocked && computerUseSkillLoading,
    orchestrationSkillDiscoveryLoading: detectedOrchestrationSkillLoading,
    setupScriptProbeReady: currentSetupScriptProbe.ready,
    computerUseSkillInstalled: !computerUseBlocked && computerUseSkillInstalled,
    computerUsePermissionStatusChecked:
      shouldReadComputerUsePermissions && computerUsePermissionStatusChecked
  })

  const { rawProgress, preBrowserSetupComplete } = useMemo(
    () =>
      getSetupGuideProgressSnapshot({
        ready,
        settings,
        featureInteractions,
        browserUseBlocked,
        browserUseSkillInstalled: shouldRefreshCoreState
          ? detectedBrowserUseSkillInstalled
          : browserUseSkillInstalled,
        computerUseBlocked,
        computerUseSkillInstalled,
        computerUsePermissionsReady:
          shouldReadComputerUsePermissions && computerUsePermissionsReady,
        computerUseUnavailable: shouldReadComputerUsePermissions && computerUseUnavailable,
        orchestrationSkillInstalled: shouldRefreshCoreState
          ? detectedOrchestrationSkillInstalled
          : orchestrationSkillInstalled,
        gitRepoCount,
        worktreesByRepo,
        hasSetupScript: currentSetupScriptProbe.hasSetupScript
      }),
    [
      shouldRefreshCoreState,
      browserUseBlocked,
      browserUseSkillInstalled,
      ready,
      computerUseUnavailable,
      computerUsePermissionsReady,
      computerUseBlocked,
      computerUseSkillInstalled,
      shouldReadComputerUsePermissions,
      detectedBrowserUseSkillInstalled,
      detectedOrchestrationSkillInstalled,
      featureInteractions,
      gitRepoCount,
      currentSetupScriptProbe.hasSetupScript,
      orchestrationSkillInstalled,
      settings,
      worktreesByRepo
    ]
  )
  return useSetupGuideBrowserMilestoneProgress(rawProgress, preBrowserSetupComplete)
}
