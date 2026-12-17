import { afterAll, describe, expect, it } from 'vitest'
import { setRendererUiLanguage } from '@/i18n/i18n'
import { matchesSettingsSearch } from '../search/settings-search'
import {
  getBrowserPaneCombinedSearchEntries,
  getBrowserPaneSettingKeywords,
  getCachedBrowserPaneSearchEntries
} from './browser-pane-search'
import { getBrowserUserAgentSearchEntry } from './browser-user-agent-search'

describe('Browser settings search gates and row keywords across locales', () => {
  afterAll(async () => {
    await setRendererUiLanguage('en')
  })

  it('matches German localized keywords on both pane gates and row helpers', async () => {
    await setRendererUiLanguage('de')
    const platform = { isMac: true }
    const entries = getCachedBrowserPaneSearchEntries(platform)

    expect(matchesSettingsSearch('Website', [entries[2]])).toBe(true)
    expect(matchesSettingsSearch('Website', getBrowserPaneCombinedSearchEntries())).toBe(true)
    expect(getBrowserPaneSettingKeywords('defaultZoom', platform)).toBe(entries[2].keywords)
  })

  it('matches Japanese localized keywords and preserves protocol and platform aliases', async () => {
    await setRendererUiLanguage('ja')
    const macEntries = getCachedBrowserPaneSearchEntries({ isMac: true })
    const winEntries = getCachedBrowserPaneSearchEntries({ isMac: false })

    expect(matchesSettingsSearch('https', [macEntries[3]])).toBe(true)
    expect(matchesSettingsSearch('localhost', [macEntries[6]])).toBe(true)
    expect(matchesSettingsSearch('user-agent', [getBrowserUserAgentSearchEntry()])).toBe(true)
    expect(getBrowserPaneSettingKeywords('linkRouting', { isMac: true })).toContain('cmd')
    expect(getBrowserPaneSettingKeywords('linkRouting', { isMac: false })).toContain('ctrl')
    expect(winEntries[3].keywords).toContain('ctrl')
  })
})
