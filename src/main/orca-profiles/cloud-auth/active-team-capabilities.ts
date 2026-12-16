// Local-only stub: there is no Orca account in this build, so no team policy ever applies.
// Kept only for callers outside the shell area; delete once none remain.
export function getActiveTeamCapabilities(): undefined {
  return undefined
}

export function isTeamFeatureBlocked(_flag: string): boolean {
  return false
}

export function onTeamFeatureBlockChanged(
  _flag: string,
  _listener: (blocked: boolean) => void
): () => void {
  return () => {}
}

export function getActivePolicyRefreshState(): 'governed' | 'member' | 'personal' | undefined {
  return undefined
}
