import { useAppStoreKey } from '@/store/use-app-store-keys'
import { appStoreActions } from '@/store/actions'
import { useTranslate } from '@/i18n/use-translate'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'
import { SettingsGroup } from '../section-layout/SettingsGroup'

export function SkillsSettingsPane(): React.JSX.Element {
  const t = useTranslate()
  const settings = useAppStoreKey('settings')
  const updateSettings = appStoreActions.updateSettings
  return (
    <div className="space-y-10">
      <SettingsGroup>
        {!isWebClientLocation() ? (
          <SettingsSwitchRow
            label={t('auto.components.settings.shareSkills.showButton', 'Show Skills button')}
            description={t(
              'auto.components.settings.shareSkills.showButtonDescription',
              'Show the Skills shortcut in the sidebar.'
            )}
            setting="showSkillsButton"
            checked={settings?.showSkillsButton === true}
            onChange={() => void updateSettings({ showSkillsButton: !settings?.showSkillsButton })}
          />
        ) : null}
      </SettingsGroup>
    </div>
  )
}
