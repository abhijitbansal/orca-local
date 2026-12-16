import React, { useCallback, useEffect } from 'react'
import { Pencil, StickyNote } from 'lucide-react'
import { HoverCardContent } from '@/components/ui/hover-card'
import { SelectedTextCopyMenu } from '@/components/clipboard/SelectedTextCopyMenu'
import { useTranslate } from '@/i18n/use-translate'
import CommentMarkdown from '../../comment-markdown/CommentMarkdown'
import {
  DetailHeader,
  MetadataActionIcon
} from '../../sidebar/workspace-card/metadata/WorktreeCardMetadataControls'
import {
  WorktreeCardDetailSection,
  WorktreeCardDetailSectionContent
} from '../../sidebar/workspace-card/details/WorktreeCardDetailSection'
import { WorktreeCardAutomationDetailSection } from '../../sidebar/workspace-card/details/WorktreeCardAutomationDetailSection'
import { WorktreeCardCliDetailSection } from '../../sidebar/workspace-card/details/WorktreeCardCliDetailSection'
import { WorktreeCardPortsDetails } from '../../sidebar/workspace-card/details/WorktreeCardPorts'
import '../../sidebar/workspace-actions/context-menu/WorktreeContextMenu'
import { WORKTREE_NATIVE_CONTEXT_MENU_ATTR } from '../../sidebar/workspace-actions/context-menu/worktree-context-menu-policy'
import { useWorktreeCardDetailsHoverControl } from '../../sidebar/workspace-card/details/worktree-card-details-hover-state'
import { useWorktreeCardFoundation } from '../../sidebar/workspace-card/controller/use-worktree-card-foundation'
import { useWorktreeCardReviewDetails } from '../../sidebar/workspace-card/details/use-worktree-card-review-details'
import { useWorktreeCardLinkedDetails } from '../../sidebar/workspace-card/details/use-worktree-card-linked-details'
import { useWorktreeCardSecondaryDetails } from '../../sidebar/workspace-card/details/use-worktree-card-secondary-details'
import { useWorkspaceReferenceLinkActions } from '../../sidebar/workspace-card/review/use-workspace-reference-link-actions'
import { LinkActionPopover } from '@/components/link-actions/LinkActionPopover'
import { ActivityThreadHoverCardSummary } from './activity-thread-hover-card-summary'
import { ActivityThreadHoverCardRoot } from './activity-thread-hover-card-root'
import type { AgentPaneThread } from '../threads/activity-thread-types'

export type ActivityThreadHoverCardProps = {
  thread: AgentPaneThread
  children: React.ReactElement
  // Keyboard focus only; pointer hover opens on rest (see activity-thread-hover-card-intent).
  openDelay?: number
  closeDelay?: number
  onJumpToWorkspace?: (thread: AgentPaneThread) => void
  canJumpToWorkspace?: boolean
  /** Keeps the preview closed, e.g. while the row's right-click menu covers it. */
  suppressed?: boolean
}

export function ActivityThreadHoverCard({
  thread,
  children,
  openDelay = 200,
  closeDelay = 120,
  onJumpToWorkspace,
  canJumpToWorkspace,
  suppressed = false
}: ActivityThreadHoverCardProps): React.JSX.Element {
  const detailsHoverControl = useWorktreeCardDetailsHoverControl()
  const open = detailsHoverControl.hoverOpen && !suppressed
  const { closeHover } = detailsHoverControl
  useEffect(() => {
    if (suppressed) {
      closeHover()
    }
  }, [suppressed, closeHover])
  const { linkActionPopoverProps, onAuxClickCapture } = useWorkspaceReferenceLinkActions(
    thread.worktree.id,
    detailsHoverControl
  )

  return (
    <ActivityThreadHoverCardRoot
      open={open}
      onOpenChange={detailsHoverControl.handleHoverOpenChange}
      openDelay={openDelay}
      closeDelay={closeDelay}
      enabled={!suppressed}
      trigger={children}
    >
      <span className="contents" onClick={(event) => event.stopPropagation()}>
        <LinkActionPopover {...linkActionPopoverProps} />
      </span>
      {open ? (
        <ActivityThreadHoverCardContent
          thread={thread}
          onAuxClickCapture={onAuxClickCapture}
          detailsHoverControl={detailsHoverControl}
          onJumpToWorkspace={onJumpToWorkspace}
          canJumpToWorkspace={canJumpToWorkspace}
        />
      ) : null}
    </ActivityThreadHoverCardRoot>
  )
}

function ActivityThreadHoverCardContent({
  thread,
  onAuxClickCapture,
  detailsHoverControl,
  onJumpToWorkspace,
  canJumpToWorkspace
}: {
  thread: AgentPaneThread
  onAuxClickCapture: (event: React.MouseEvent) => void
  detailsHoverControl: ReturnType<typeof useWorktreeCardDetailsHoverControl>
  onJumpToWorkspace?: (thread: AgentPaneThread) => void
  canJumpToWorkspace?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const { worktree, repo } = thread
  const foundation = useWorktreeCardFoundation({ worktree, repo: repo ?? undefined })
  const review = useWorktreeCardReviewDetails({
    worktree,
    repo: repo ?? undefined,
    settings: foundation.settings,
    hasProjectGroups: foundation.hasProjectGroups,
    cardProps: foundation.cardProps,
    newCardStyle: foundation.newCardStyle
  })
  const linked = useWorktreeCardLinkedDetails({
    worktree,
    newCardStyle: foundation.newCardStyle,
    deleteState: foundation.deleteState,
    branch: review.branch,
    issueEntry: review.issueEntry,
    linearIssueEntry: review.linearIssueEntry,
    linearIssueFallbackEntry: review.linearIssueFallbackEntry,
    prDisplay: review.prDisplay
  })

  const secondary = useWorktreeCardSecondaryDetails({
    worktree,
    showStatus: true,
    showIssue: true,
    showLinearIssue: true,
    showJiraIssue: true,
    showPR: true,
    showAutomation: true,
    showCli: true,
    showComment: true,
    showPorts: true,
    issueDisplay: linked.issueDisplay,
    linearIssueDisplay: linked.linearIssueDisplay,
    jiraIssueDisplay: linked.jiraIssueDisplay,
    newCardStyle: foundation.newCardStyle,
    newCardStyleV2: foundation.newCardStyleV2,
    compactCards: foundation.compactCards,
    cardDetails: foundation.cardDetails,
    agentActivityDisplayMode: foundation.agentActivityDisplayMode,
    workspacePorts: foundation.workspacePorts,
    settings: foundation.settings
  })

  const dismissAndRun = useCallback(
    (handler: ((event: React.MouseEvent) => void) | undefined) => (event: React.MouseEvent) => {
      detailsHoverControl.closeHover()
      handler?.(event)
    },
    [detailsHoverControl]
  )

  return (
    <HoverCardContent
      side="right"
      align="start"
      sideOffset={8}
      className="w-80 max-h-[30rem] overflow-y-auto p-3 text-xs scrollbar-sleek"
      {...{ [WORKTREE_NATIVE_CONTEXT_MENU_ATTR]: '' }}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onAuxClickCapture={onAuxClickCapture}
    >
      <SelectedTextCopyMenu className="space-y-3">
        <ActivityThreadHoverCardSummary
          thread={thread}
          settings={foundation.settings}
          onJumpToWorkspace={
            onJumpToWorkspace ? dismissAndRun(() => onJumpToWorkspace(thread)) : undefined
          }
          canJumpToWorkspace={canJumpToWorkspace}
        />

        {/* Automation Provenance */}
        {secondary.metaAutomationProvenance && (
          <WorktreeCardAutomationDetailSection
            provenance={secondary.metaAutomationProvenance}
            onOpenAutomation={
              foundation.handleOpenAutomation
                ? dismissAndRun(foundation.handleOpenAutomation)
                : undefined
            }
            onOpenAutomationRun={
              foundation.handleOpenAutomationRun
                ? dismissAndRun(foundation.handleOpenAutomationRun)
                : undefined
            }
          />
        )}

        {/* CLI Provenance */}
        {secondary.metaCliProvenance && (
          <WorktreeCardCliDetailSection provenance={secondary.metaCliProvenance} />
        )}

        {/* Notes / Comment */}
        {(secondary.hoverComment ?? '').trim().length > 0 && (
          <WorktreeCardDetailSection>
            <DetailHeader
              icon={<StickyNote className="size-3 text-muted-foreground" />}
              label={t('auto.components.sidebar.WorktreeCardMeta.93cbea12c2', 'Notes')}
              actions={
                <MetadataActionIcon
                  label={t('auto.components.sidebar.WorktreeCardMeta.c7fa72ead0', 'Edit notes')}
                  onClick={foundation.handleEditComment}
                >
                  <Pencil className="size-3" />
                </MetadataActionIcon>
              }
            />
            <WorktreeCardDetailSectionContent className="space-y-2">
              <CommentMarkdown
                content={secondary.hoverComment ?? ''}
                className="text-[11.5px] text-foreground break-words leading-normal [&_.comment-md-p]:block [&_.comment-md-p+.comment-md-p]:mt-1"
              />
            </WorktreeCardDetailSectionContent>
          </WorktreeCardDetailSection>
        )}

        {/* Ports */}
        {foundation.workspacePorts.length > 0 && (
          <WorktreeCardPortsDetails ports={foundation.workspacePorts} />
        )}
      </SelectedTextCopyMenu>
    </HoverCardContent>
  )
}
