import React from 'react'
import { CalendarClock, CircleDot, SquareTerminal, StickyNote } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { LinearIcon } from '@/components/icons/LinearIcon'
import { JiraIcon } from '@/components/icons/JiraIcon'
import { MetaIconBadge } from './WorktreeCardMetadataControls'
import type {
  WorktreeCardMetaBadgesProps,
  WorktreeCardMetaBadgesRootProps
} from './worktree-card-meta-types'
import { useTranslate } from '@/i18n/use-translate'
import { BotAvatar } from '@/components/bots/BotAvatar'

export function hasComment(comment: string | null): boolean {
  return (comment ?? '').trim().length > 0
}

export function hasWorktreeCardDetails({
  issue,
  linearIssue,
  jiraIssue,
  review,
  comment,
  automationProvenance,
  cliProvenance,
  bot
}: WorktreeCardMetaBadgesProps): boolean {
  return Boolean(
    issue ||
    linearIssue ||
    jiraIssue ||
    review ||
    hasComment(comment) ||
    automationProvenance ||
    cliProvenance ||
    bot
  )
}

export const WorktreeCardMetaBadges = React.forwardRef<
  HTMLDivElement,
  WorktreeCardMetaBadgesRootProps
>(function WorktreeCardMetaBadges(
  {
    issue,
    linearIssue,
    jiraIssue,
    review,
    comment,
    automationProvenance,
    cliProvenance,
    bot,
    className,
    ...props
  },
  ref
): React.JSX.Element | null {
  const t = useTranslate()
  if (
    !hasWorktreeCardDetails({
      issue,
      linearIssue,
      jiraIssue,
      review,
      comment,
      automationProvenance,
      cliProvenance,
      bot
    })
  ) {
    return null
  }

  return (
    // Radix asChild needs trigger props/ref forwarded to the DOM node for attachment-only hover.
    <div
      ref={ref}
      {...props}
      className={cn('ml-auto flex shrink-0 items-center gap-1 pr-1.5', className)}
      aria-label={t('auto.components.sidebar.WorktreeCardMeta.3e65e11cc6', 'Workspace metadata')}
    >
      {hasComment(comment) && (
        <MetaIconBadge
          label={t('auto.components.sidebar.WorktreeCardMeta.fe075cb851', 'Workspace notes')}
        >
          <StickyNote className="text-muted-foreground" />
        </MetaIconBadge>
      )}
      {automationProvenance && (
        <MetaIconBadge
          label={t(
            'auto.components.sidebar.WorktreeCardMeta.automationCreated',
            'Created by automation'
          )}
        >
          <CalendarClock className="text-muted-foreground" />
        </MetaIconBadge>
      )}
      {bot && (
        <MetaIconBadge label={t('bots.workspaces.madeBy', 'Made by {{name}}', { name: bot.name })}>
          <BotAvatar bot={bot} className="size-3.5 rounded-sm border-0 text-[9px]" />
        </MetaIconBadge>
      )}
      {/* A bot's worker makes its workspaces through the CLI, so the bot is the origin worth showing. */}
      {cliProvenance && !bot && (
        <MetaIconBadge
          label={t('auto.components.sidebar.WorktreeCardMeta.cliCreated', 'Created by Orca CLI')}
        >
          <SquareTerminal className="text-muted-foreground" />
        </MetaIconBadge>
      )}
      {issue && (
        <MetaIconBadge
          label={t(
            'auto.components.sidebar.WorktreeCardMeta.3f2649eeb8',
            'Linked issue #{{value0}}',
            { value0: issue.number }
          )}
        >
          <CircleDot className="text-muted-foreground" />
        </MetaIconBadge>
      )}
      {linearIssue && (
        <MetaIconBadge
          label={t(
            'auto.components.sidebar.WorktreeCardMeta.b105fd3057',
            'Linked Linear {{value0}}',
            { value0: linearIssue.identifier }
          )}
        >
          <LinearIcon className="text-muted-foreground" />
        </MetaIconBadge>
      )}
      {jiraIssue && (
        <MetaIconBadge
          label={t(
            'auto.components.sidebar.WorktreeCardMeta.linkedJira',
            'Linked Jira {{value0}}',
            { value0: jiraIssue.identifier }
          )}
        >
          <JiraIcon className="text-muted-foreground" />
        </MetaIconBadge>
      )}
    </div>
  )
})
