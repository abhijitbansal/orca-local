import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { WorkspaceLinkedItemRow } from '../../sidebar/workspace-card/review/workspace-hover-attachments'

export function useBrowserNewTabLinkedItems(
  _worktree: Worktree,
  _repo: Repo | undefined
): WorkspaceLinkedItemRow[] {
  return []
}
