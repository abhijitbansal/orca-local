import type { ReactNode } from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { botQueueFollowUps } from '../../../../../shared/bots/bot-follow-up-behavior'
import { useTranslate } from '@/i18n/use-translate'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { useAppStateValue } from '@/store/retained-views/app-state-view'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import type { SettingsHostScope } from '../host-scope/settings-host-scope'
import { matchesSettingsSearch } from '../search/settings-search'
import { SettingsGroupHeader } from '../section-layout/SettingsGroup'
import { WorkspaceCleanupSettingsPane } from '../workspace-cleanup/WorkspaceCleanupSettingsPane'
import { getWorkspaceCleanupSettingsSearchParts } from '../workspace-cleanup/workspace-cleanup-settings-search'
import { LocalBotsGroup } from './BotSettingsGroups'

/** The bots switch and this computer's bot settings, then its bots. */
export function BotsSettingsPane({
  settings,
  updateSettings,
  updateCleanupSettings,
  cleanupHostScope,
  cleanupHostPicker
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void
  updateCleanupSettings: (updates: Partial<GlobalSettings>) => Promise<void> | void
  cleanupHostScope: SettingsHostScope
  cleanupHostPicker?: ReactNode
}): React.JSX.Element {
  const t = useTranslate()
  const enabled = settings.botsEnabled !== false
  const query = useAppStateValue((state) => state.settingsSearchQuery)
  const showCleanup = matchesSettingsSearch(query, [
    getWorkspaceCleanupSettingsSearchParts().botWorkspaces
  ])
  const enableRow = (
    <SettingsSwitchRow
      label={t('settings.bots.enable', 'Enable bots')}
      description={t(
        'settings.bots.enableDescriptionLocal',
        'Shows bots on this computer and lets them run automations. Turning this off hides them; their folders, memory and chats stay where they are.'
      )}
      checked={enabled}
      onChange={() => updateSettings({ botsEnabled: !enabled })}
    />
  )
  return (
    <div className="space-y-10">
      <div>
        {enableRow}
        {enabled ? (
          <SettingsSwitchRow
            label={t('settings.bots.askAgentSwitch', 'Ask before switching a bot’s agent')}
            description={t(
              'settings.bots.askAgentSwitchDescription',
              'Confirm before switching the agent in a bot’s Home Chat, which also changes the bot’s default agent.'
            )}
            checked={!settings.skipBotAgentSwitchConfirm}
            onChange={() =>
              updateSettings({ skipBotAgentSwitchConfirm: !settings.skipBotAgentSwitchConfirm })
            }
          />
        ) : null}
        {enabled ? (
          <SettingsSwitchRow
            label={t('settings.bots.queueFollowUps', 'Queue follow-ups while a bot works')}
            description={t(
              'settings.bots.queueFollowUpsDescriptionLocal',
              'On, a message you send while a bot is working waits until it finishes. Off, the bot picks it up at its next step.'
            )}
            checked={botQueueFollowUps(settings)}
            onChange={() =>
              updateSettings({ botFollowUps: botQueueFollowUps(settings) ? 'steer' : 'queue' })
            }
          />
        ) : null}
      </div>
      {showCleanup ? (
        <div className="space-y-3">
          <SettingsGroupHeader
            title={t('components.settings.workspaceCleanup.automatic.title', 'Automatic cleanup')}
            action={cleanupHostPicker}
            wrapAction
          />
          <WorkspaceCleanupSettingsPane
            key={runtimeTargetEnvironmentId(cleanupHostScope.target) ?? 'local'}
            hostScope={cleanupHostScope}
            settings={settings}
            updateSettings={updateCleanupSettings}
            botRuleOnly
          />
        </div>
      ) : null}
      {enabled ? <LocalBotsGroup /> : null}
    </div>
  )
}
