import type React from 'react'
import { useEffect, useState } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { SearchableSetting } from '../section-layout/SearchableSetting'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SettingsRow } from '../form-controls/SettingsFormControls'
import { getGeneralAboutSearchEntry } from './general-search'

export function GeneralAboutSection(): React.JSX.Element {
  const t = useTranslate()
  const [appVersion, setAppVersion] = useState<string | null>(null)
  const entry = getGeneralAboutSearchEntry()

  useEffect(() => {
    let cancelled = false
    void window.api.app.getVersion().then((version) => {
      if (!cancelled) {
        setAppVersion(version)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <SettingsGroup title={entry.title}>
      <SearchableSetting
        title={entry.title}
        description={entry.description}
        keywords={entry.keywords}
      >
        <SettingsRow
          label={t('settings.general.about.versionLabel', 'Version')}
          control={<span className="select-text text-sm text-muted-foreground">{appVersion}</span>}
        />
      </SearchableSetting>
    </SettingsGroup>
  )
}
