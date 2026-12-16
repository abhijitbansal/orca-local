import type { Translate } from '@/i18n/use-translate'
import { getWorktreeGitIdentityDisplay } from '../../../../../../shared/worktree/row-display/git-identity-display'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import type { WorktreeCardPrDisplay } from './worktree-card-pr-display'

// Local-only stub: hosted reviews and issue trackers are removed, so a card never has review or issue details.
/** The cache entries a worktree's review is read from; there are none, so the keys stay empty. */
export function getWorktreeReviewCacheKeys(
  worktree: Worktree,
  _repo: Repo | undefined,
  _settings: GlobalSettings | null | undefined
): { branch: string; hostedReviewCacheKey: string; prCacheKey: string } {
  const gitIdentityDisplay = getWorktreeGitIdentityDisplay(worktree)
  const branch = gitIdentityDisplay?.kind === 'branch' ? gitIdentityDisplay.branchName : ''
  return { branch, hostedReviewCacheKey: '', prCacheKey: '' }
}

/** The review a card shows; with no hosted review cache a card shows none. */
export function deriveWorktreeCardPrDisplay(
  _worktree: Worktree,
  _hostedReviewEntry: unknown,
  _prCacheEntry: unknown,
  _t?: Translate
): { prDisplay: WorktreeCardPrDisplay | null; cachedBranchFallbackGitHubPRNumber: number | null } {
  return { prDisplay: null, cachedBranchFallbackGitHubPRNumber: null }
}
