import { GENERAL_SETTING_ANCHORS } from '../general/general-setting-anchors'
import { getGeneralEditorSettingKeywords } from './general-editor-search'
import type React from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import { useTranslate } from '@/i18n/use-translate'
import { isMacUserAgent } from '@/app-shell/platform/user-agent-platform'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsSwitchRow } from '../form-controls/SettingsFormControls'

type RichMarkdownSpellcheckSettingProps = {
  settings: Pick<GlobalSettings, 'richMarkdownSpellcheckEnabled'>
  updateSettings: (updates: Partial<GlobalSettings>) => void
}

export function RichMarkdownSpellcheckSetting({
  settings,
  updateSettings
}: RichMarkdownSpellcheckSettingProps): React.JSX.Element | null {
  const t = useTranslate()
  const enabled = settings.richMarkdownSpellcheckEnabled ?? true

  // Only macOS keeps a spellchecker: elsewhere main turns it off rather than download dictionaries.
  if (!isMacUserAgent()) {
    return null
  }

  return (
    <SearchableSetting
      id={GENERAL_SETTING_ANCHORS.spellcheck}
      title={t(
        'auto.components.settings.GeneralEditorSettingsSection.a0361dfb05',
        'Rich Markdown spellcheck'
      )}
      description={t(
        'auto.components.settings.GeneralEditorSettingsSection.5195f0b9ef',
        'Show browser spelling underlines and suggestions while editing rich Markdown.'
      )}
      keywords={getGeneralEditorSettingKeywords(GENERAL_SETTING_ANCHORS.spellcheck)}
    >
      <SettingsSwitchRow
        label={t(
          'auto.components.settings.GeneralEditorSettingsSection.a0361dfb05',
          'Rich Markdown spellcheck'
        )}
        description={t(
          'auto.components.settings.GeneralEditorSettingsSection.5195f0b9ef',
          'Show browser spelling underlines and suggestions while editing rich Markdown.'
        )}
        checked={enabled}
        onChange={() => updateSettings({ richMarkdownSpellcheckEnabled: !enabled })}
      />
    </SearchableSetting>
  )
}
