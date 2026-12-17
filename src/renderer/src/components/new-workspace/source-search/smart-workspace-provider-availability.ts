export function canUseGitLabSmartSource({
  localGitlabAvailable,
  repoBackedSourcesDisabled
}: {
  localGitlabAvailable: boolean
  repoBackedSourcesDisabled: boolean
}): boolean {
  return !repoBackedSourcesDisabled && localGitlabAvailable
}
