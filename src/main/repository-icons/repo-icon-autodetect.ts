import type { ExecutionHostId } from '../../shared/execution-host/execution-host'
import type { RepoKind } from '../../shared/repository/repo-types'
import { resolveFilesystemRouteForHost } from '../providers/execution-host-provider-dispatch'
import type { RepoIcon } from '../../shared/repository/appearance/repo-icon'
import { detectGitRemoteIdentity } from '../workspaces/catalog/repo-git-remote-identity'
import { detectRepoFileIcon } from './repo-icon-file-detection'

export async function detectRepoIcon({
  repoPath,
  executionHostId
}: {
  repoPath: string
  executionHostId: ExecutionHostId
}): Promise<RepoIcon | undefined> {
  try {
    const route = resolveFilesystemRouteForHost(executionHostId)
    const fileIcon = await detectRepoFileIcon(repoPath, route)
    if (fileIcon) {
      return fileIcon
    }
  } catch {
    // Icon failures must not prevent repo creation.
  }
  return undefined
}

export async function detectRepoLocalMetadata({
  repoPath,
  kind,
  executionHostId
}: {
  repoPath: string
  kind: RepoKind
  executionHostId: ExecutionHostId
}) {
  const gitRemoteIdentity =
    kind === 'git'
      ? await detectGitRemoteIdentity(repoPath, executionHostId, { hostGit: true })
      : null
  const repoIcon = await detectRepoIcon({ repoPath, executionHostId })
  return {
    ...(repoIcon ? { repoIcon } : {}),
    ...(gitRemoteIdentity ? { gitRemoteIdentity } : {})
  }
}
