import { useTranslate } from '@/i18n/use-translate'
import { getTaskPageGitHubWorkItemStateLabel } from '@/components/task-page/github/listing/task-page-github-work-item-status'
import type { BotItemGitHubRow } from '../../../../../shared/bots/bot-item-link-rows'
import { BotItemChipButton } from './BotItemChipButton'
import { gitHubIcon, useOpenWeb } from './BotItemLinks'
import { checksLabel } from './bot-item-github-checks-label'

/** A PR or issue chip; its tooltip says what the bot last reported. */
export function BotItemGitHubChip({ row }: { row: BotItemGitHubRow }): React.JSX.Element {
  const t = useTranslate()
  const openWeb = useOpenWeb()
  const tip = [
    row.state
      ? getTaskPageGitHubWorkItemStateLabel({ type: row.type, state: row.state }, t)
      : t('bots.items.link.notRead', 'Not read yet'),
    checksLabel(t, row.checks),
    row.repo
  ]
    .filter(Boolean)
    .join(' · ')
  const label =
    row.title ??
    (row.type === 'pr'
      ? t('bots.items.link.pr', 'PR #{{number}}', { number: row.number })
      : t('bots.items.link.issue', 'Issue #{{number}}', {
          number: row.number
        }))
  return (
    <BotItemChipButton
      icon={gitHubIcon(row)}
      label={label}
      suffix={row.title ? `#${row.number}` : null}
      tip={tip}
      onClick={(event) => openWeb(row.url, event)}
    />
  )
}
