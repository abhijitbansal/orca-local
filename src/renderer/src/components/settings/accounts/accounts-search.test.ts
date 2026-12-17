import { afterAll, describe, expect, it } from 'vitest'
import { setRendererUiLanguage } from '@/i18n/i18n'
import { matchesSettingsSearch } from '../search/settings-search'
import { getAccountsClaudeSearchEntries } from './accounts-claude-search'
import {
  getAccountsAntigravitySearchEntries,
  getAccountsOpencodeSearchEntries,
  getAccountsPaneSearchEntries
} from './accounts-search'

describe('Accounts settings section search gates cover child localized keywords', () => {
  afterAll(async () => {
    await setRendererUiLanguage('en')
  })

  it('matches German child keywords on Claude and Antigravity section gates', async () => {
    await setRendererUiLanguage('de')

    expect(matchesSettingsSearch('Neustart', getAccountsClaudeSearchEntries())).toBe(true)
    expect(matchesSettingsSearch('Neustart', getAccountsAntigravitySearchEntries())).toBe(true)
  })

  it('matches Japanese child keywords and preserved protocol aliases on OpenCode and MiniMax', async () => {
    await setRendererUiLanguage('ja')

    expect(matchesSettingsSearch('APIキー', getAccountsOpencodeSearchEntries())).toBe(true)
    expect(matchesSettingsSearch('api key', getAccountsOpencodeSearchEntries())).toBe(true)
    expect(matchesSettingsSearch('APIキー', getAccountsPaneSearchEntries())).toBe(true)
  })
})
