// Where the bot runs, read-only: its computer and its folder.
import { Copy, Folder, Laptop, Server } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { copyPathText } from '@/lib/clipboard/copy-path-text'
import type { Bot } from '../../../../../shared/bot-types'
import { getLocalExecutionHostLabel } from '../../../../../shared/execution-host/execution-host'
import { botFolderDisplay } from '../bot-presentation'
import { useBotHostLabel } from '../use-bot-host-label'
import { translateLocalExecutionHostLabel } from '@/runtime/hosts/display/execution-host-label'
import { SettingsInsetGroup, SettingsInsetRow } from './BotSettingsRows'

/** This computer's label, as Settings › Bots names its group; the saved computer's name for a bot kept from another one. */
export function useBotComputerName(bot: Pick<Bot, 'hostId'>): string {
  const t = useTranslate()
  return (
    useBotHostLabel(bot.hostId) ?? translateLocalExecutionHostLabel(getLocalExecutionHostLabel(), t)
  )
}

export function BotComputerPage({
  bot,
  folderPath
}: {
  bot: Bot
  folderPath: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const host = useBotHostLabel(bot.hostId)
  const name = useBotComputerName(bot)
  const copyPath = (): void => {
    if (folderPath) {
      void copyPathText(folderPath, t('bots.settingsView.pathCopied', 'Path copied'))
    }
  }
  return (
    <SettingsInsetGroup
      foot={
        host
          ? t(
              'bots.settingsView.computerUnsupportedFoot',
              'This build can’t reach {{host}}, so this bot can’t run or be changed here.',
              { host }
            )
          : t('bots.settingsView.computerFootLocal', 'Its tools and files live on this computer.')
      }
    >
      <SettingsInsetRow
        icon={host ? <Server /> : <Laptop />}
        title={name}
        detail={
          host
            ? t('bots.settingsView.computerUnsupported', 'Not supported in this build')
            : t('bots.settingsView.thisComputerDetail', 'This computer')
        }
      />
      <SettingsInsetRow
        icon={<Folder />}
        title={t('bots.settingsView.folder', 'Folder')}
        detail={botFolderDisplay(bot.folder)}
        end={
          folderPath ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('bots.settingsView.copyPath', 'Copy path')}
              onClick={copyPath}
            >
              <Copy />
            </Button>
          ) : undefined
        }
      />
    </SettingsInsetGroup>
  )
}
