import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { BotAppRowButton } from './BotAppRow'
import type { BotDirectApp } from './bot-app-catalog'

/** A direct app as the dialog lists it, under the name it shows, and whether the bot has it. */
export type DirectRow = {
  app: BotDirectApp
  name: string
  added: boolean
  /** The site or host it was added at, when not the default. */
  tag?: string
}

/** An added row's action: the bot's apps. */
export function ManageButton({
  name,
  onClick
}: {
  name: string
  onClick: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <BotAppRowButton
      aria-label={t('bots.connectors.manageNamed', 'Manage {{name}}', { name })}
      onClick={onClick}
      className="min-w-0 shrink"
    >
      <span className="truncate">{t('bots.connectors.manage', 'Manage')}</span>
    </BotAppRowButton>
  )
}
