// Local-only stub: there is no Orca account in this build, so no team policy ever applies.
import type { OrcaCloudCapabilities } from '../../../shared/orca-profiles/orca-cloud-capabilities'
import type { OrcaCloudTeamFeatureFlag } from '../../../shared/orca-profiles/orca-cloud-team-policy'
import type { OrcaProfileSummary } from '../../../shared/orca-profiles/orca-profiles'

export function getActiveOrcaSessionAccount(): string | null {
  return null
}

export function getActiveTeamCapabilities(): OrcaCloudCapabilities | undefined {
  return undefined
}

export function isTeamFeatureBlocked(_flag: OrcaCloudTeamFeatureFlag): boolean {
  return false
}

export function onTeamFeatureBlockChanged(
  _flag: OrcaCloudTeamFeatureFlag,
  _listener: (blocked: boolean) => void
): () => void {
  return () => {}
}

export function isActiveManagedAuthBlocked(_now = Date.now()): boolean {
  return false
}

export function observeActiveTeamProfile(_root: string, _profile: OrcaProfileSummary): void {}

export function getActivePolicyRefreshState(): 'governed' | 'member' | 'personal' | undefined {
  return undefined
}

export function onTeamCapabilitiesInvalidated(_listener: () => void): () => void {
  return () => {}
}
