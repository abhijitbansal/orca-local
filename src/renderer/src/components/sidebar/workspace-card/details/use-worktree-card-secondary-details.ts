import { useAppStoreFields } from '@/store/use-app-store-keys'
import { useCallback } from 'react'

import { openLinkedUrlInWorkspaceBrowser } from './worktree-card-linked-url-open'
import { hasWorktreeCardDetails } from '../metadata/WorktreeCardMetaBadges'
import './WorktreeCardMeta'
import { usePromptCacheCountdownStartedAt } from '../activity/CacheTimer'
import { useIsWorktreePickingSendTarget } from '../activity/use-worktree-agent-send-targets'
import { useWorktreeAgentExpansionState } from '../activity/worktree-card-agents-expansion-state'
import { useWorktreeAgentRows } from '../activity/useWorktreeAgentRows'
import type { WorktreeCardProps } from '../controller/worktree-card-model'
import type { WorktreeCardPrDisplay } from '../review/worktree-card-pr-display'
import type { useWorktreeCardFoundation } from '../controller/use-worktree-card-foundation'
import type { useWorktreeCardLinkedDetails } from './use-worktree-card-linked-details'
import { useWorktreeBot } from '@/components/bots/use-worktree-bot'
import { selectBotsEnabled } from '@/lib/bots-enabled'

type Foundation = ReturnType<typeof useWorktreeCardFoundation>
type LinkedDetails = ReturnType<typeof useWorktreeCardLinkedDetails>

export function useWorktreeCardSecondaryDetails({
  worktree,
  showStatus,
  showIssue,
  showLinearIssue,
  showJiraIssue,
  showPR,
  showAutomation,
  showCli,
  showBot = true,
  showComment,
  showPorts,
  issueDisplay,
  linearIssueDisplay,
  jiraIssueDisplay,
  newCardStyle,
  newCardStyleV2,
  compactCards,
  cardDetails,
  agentActivityDisplayMode,
  workspacePorts,
  settings
}: Pick<WorktreeCardProps, 'worktree'> &
  Pick<
    Foundation,
    | 'newCardStyle'
    | 'newCardStyleV2'
    | 'compactCards'
    | 'cardDetails'
    | 'agentActivityDisplayMode'
    | 'workspacePorts'
    | 'settings'
  > &
  Pick<LinkedDetails, 'issueDisplay' | 'linearIssueDisplay' | 'jiraIssueDisplay'> & {
    showStatus: boolean
    showIssue: boolean
    showLinearIssue: boolean
    showJiraIssue: boolean
    showPR: boolean
    showAutomation: boolean
    showCli: boolean
    /** Off under the card's own bot, where its avatar only repeats the section. */
    showBot?: boolean
    showComment: boolean
    showPorts: boolean
  }) {
  // Why: unread lives in the left status lane, so the Status toggle owns both the dot/PR slot and unread emphasis.
  const showUnreadEmphasis = showStatus && worktree.isUnread
  const hoverIssue = issueDisplay
  const hoverLinearIssue = linearIssueDisplay
  const hoverJiraIssue = jiraIssueDisplay
  // Why: no forge review data is cached any more, so no card carries a PR display.
  const hoverReview: WorktreeCardPrDisplay | null = null
  const statusLaneReview: WorktreeCardPrDisplay | null = null
  const hoverComment = worktree.comment
  const metaIssue = showIssue ? hoverIssue : null
  const metaLinearIssue = showLinearIssue ? hoverLinearIssue : null
  const metaJiraIssue = showJiraIssue ? hoverJiraIssue : null
  const metaReview = showPR ? hoverReview : null
  const metaAutomationProvenance = showAutomation ? worktree.automationProvenance : null
  const metaCliProvenance = showCli ? worktree.cliProvenance : null
  const showBotOwner = useAppStoreFields(
    ['settings', 'orcaProfileAuthStatus', 'hideBotCreatedWorkspaces'],
    ({ settings: currentSettings, orcaProfileAuthStatus, hideBotCreatedWorkspaces }) =>
      hideBotCreatedWorkspaces === false &&
      selectBotsEnabled({ settings: currentSettings, orcaProfileAuthStatus })
  )
  const metaBot = useWorktreeBot(
    worktree,
    showBot && showBotOwner && settings?.botsEnabled !== false
  )
  const metaComment = showComment ? hoverComment : null
  const showInlineAgentList = cardDetails.inlineAgents
  const inlineAgentRows = useWorktreeAgentRows(
    worktree.id,
    newCardStyle || showInlineAgentList,
    worktree.hostId
  )
  const canFoldInV2 =
    newCardStyleV2 &&
    showInlineAgentList &&
    agentActivityDisplayMode === 'compact' &&
    inlineAgentRows.length > 0
  const { compactRootListExpanded } = useWorktreeAgentExpansionState(
    worktree.id,
    worktree.hostId,
    canFoldInV2
  )
  const pickingSendTarget = useIsWorktreePickingSendTarget(worktree.id, canFoldInV2)
  // Why: must match WorktreeCardAgentsGate's fold, which unfolds while picking a send target.
  const foldedInNewStyle = canFoldInV2 && !pickingSendTarget && !compactRootListExpanded
  const inlineAgentRowsVisible =
    showInlineAgentList &&
    agentActivityDisplayMode === 'compact' &&
    inlineAgentRows.length > 0 &&
    !foldedInNewStyle
  const showAggregateCacheTimer = !compactCards && !inlineAgentRowsVisible
  const openLinkedUrlInBrowser = useCallback(
    (url: string): void => void openLinkedUrlInWorkspaceBrowser(worktree.id, url),
    [worktree.id]
  )
  const handleOpenIssueInBrowser = openLinkedUrlInBrowser
  // PR focused (v1) draws the PR in its status lane; v2 draws reviews beside the title; Classic lists it with details.
  const reviewInStatusLane = newCardStyle && !newCardStyleV2
  const hasDetails = hasWorktreeCardDetails({
    issue: metaIssue,
    linearIssue: metaLinearIssue,
    jiraIssue: metaJiraIssue,
    review: newCardStyle ? null : metaReview,
    comment: metaComment,
    automationProvenance: metaAutomationProvenance,
    cliProvenance: metaCliProvenance,
    bot: metaBot
  })
  const hasPorts = showPorts && workspacePorts.length > 0
  const cacheStartedAt = usePromptCacheCountdownStartedAt(worktree.id, showAggregateCacheTimer)
  // Reuse subscribed card settings to avoid another per-card listener on every store write.
  const cacheTtlMs = showAggregateCacheTimer ? (settings?.promptCacheTtlMs ?? 0) : 0

  return {
    showUnreadEmphasis,
    hoverIssue,
    hoverLinearIssue,
    hoverJiraIssue,
    hoverReview,
    statusLaneReview,
    hoverComment,
    metaIssue,
    metaLinearIssue,
    metaJiraIssue,
    metaReview,
    metaAutomationProvenance,
    metaCliProvenance,
    metaBot,
    metaComment,
    showInlineAgentList,
    inlineAgentRows,
    handleOpenIssueInBrowser,
    reviewInStatusLane,
    hasDetails,
    hasPorts,
    cacheStartedAt,
    cacheTtlMs
  }
}
