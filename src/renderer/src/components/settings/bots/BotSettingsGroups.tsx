// Settings › Bots below the switches: this computer's bots, each opening its settings in place.
import React from 'react'
import { BotAvatar } from '@/components/bots/BotAvatar'
import { botAgentLabel } from '@/components/bots/bot-presentation'
import { openBotSettingsPage } from '@/components/bots/bot-settings-open'
import {
  SettingsInsetGroup,
  SettingsInsetRow
} from '@/components/bots/settings-view/BotSettingsRows'
import { useTranslate } from '@/i18n/use-translate'
import { useHostBots } from '@/lib/bot-catalog'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'

export function LocalBotsGroup(): React.JSX.Element | null {
  const t = useTranslate()
  const bots = useHostBots(LOCAL_EXECUTION_HOST_ID)
  if (bots.length === 0) {
    return null
  }
  return (
    <SettingsInsetGroup title={t('settings.bots.title', 'Bots')}>
      {bots.map((bot) => (
        <SettingsInsetRow
          key={bot.id}
          icon={<BotAvatar bot={bot} className="size-6 rounded-md text-xs" />}
          title={bot.name}
          detail={[
            botAgentLabel(bot.agent),
            bot.paused
              ? t('bots.settingsPage.paused', 'Paused')
              : t('bots.settingsPage.active', 'Active')
          ].join(' · ')}
          onOpen={() => openBotSettingsPage(bot.id)}
        />
      ))}
    </SettingsInsetGroup>
  )
}
