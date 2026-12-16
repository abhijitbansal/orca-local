import { getWorktreeGitIdentityDisplay } from '../../../../../../shared/worktree/row-display/git-identity-display'
import { isFolderRepo } from '../../../../../../shared/repository/repo-kind'
import { parseWorkspaceKey } from '../../../../../../shared/workspace/identity/workspace-scope'
import type { WorktreeCardProps } from '../controller/worktree-card-model'
import type { useWorktreeCardFoundation } from '../controller/use-worktree-card-foundation'

type Foundation = ReturnType<typeof useWorktreeCardFoundation>

export function useWorktreeCardReviewDetails({
  worktree,
  repo,
  hasProjectGroups,
  cardProps,
  newCardStyle
}: Pick<WorktreeCardProps, 'worktree' | 'repo'> &
  Pick<Foundation, 'hasProjectGroups' | 'cardProps' | 'newCardStyle'>) {
  const gitIdentityDisplay = getWorktreeGitIdentityDisplay(worktree)
  const detachedHeadDisplay = gitIdentityDisplay?.kind === 'detached' ? gitIdentityDisplay : null
  const branch = gitIdentityDisplay?.kind === 'branch' ? gitIdentityDisplay.branchName : ''
  const folderWorkspaceId = worktree.id.startsWith('folder:')
    ? parseWorkspaceKey(worktree.id)?.type === 'folder'
      ? worktree.id.slice('folder:'.length)
      : null
    : null
  const isFolder = repo ? isFolderRepo(repo) : folderWorkspaceId !== null
  const hasPathIdentityEnabled = cardProps.includes('branch')
  const branchIdentityDisplay = !isFolder && branch.length > 0 ? branch : undefined
  // Why: without project groups a folder path is opt-in (Card display › Folder path), so hovers and
  // cards that never showed it keep hiding it until someone turns that row on.
  const folderPathIdentityDisplay =
    isFolder && (hasProjectGroups || hasPathIdentityEnabled) && worktree.path.trim().length > 0
      ? worktree.path
      : undefined
  const identityDisplay = branchIdentityDisplay ?? folderPathIdentityDisplay
  const showIdentityInNewCard = newCardStyle && hasPathIdentityEnabled && Boolean(identityDisplay)
  const folderMetaRowContent = newCardStyle
    ? hasPathIdentityEnabled && Boolean(folderPathIdentityDisplay)
    : isFolder

  return {
    detachedHeadDisplay,
    branch,
    folderWorkspaceId,
    isFolder,
    branchIdentityDisplay,
    folderPathIdentityDisplay,
    identityDisplay,
    showIdentityInNewCard,
    folderMetaRowContent
  }
}
