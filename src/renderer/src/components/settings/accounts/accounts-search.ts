import type { SettingsSearchEntry } from '../search/settings-search'
import { translate } from '@/i18n/i18n'
import { translateSearchKeyword } from '../search/settings-search-keywords'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { getAccountsClaudeSearchEntries } from './accounts-claude-search'
import {
  ACCOUNTS_MINIMAX_SECTION_ID,
  getAccountsMiniMaxSearchEntries
} from './accounts-minimax-search'
import { getRunningSessionSwitchSearchEntries } from './running-session-switch-search'
export { getAccountsMiniMaxSearchEntries }

export const ACCOUNTS_SECTION_IDS = {
  codex: 'accounts-codex',
  minimax: ACCOUNTS_MINIMAX_SECTION_ID,
  grok: 'accounts-grok',
  antigravity: 'accounts-antigravity',
  cursor: 'accounts-cursor'
} as const

export const getAccountsLocationSearchEntries = createLocalizedCatalog(() => [
  {
    title: translate('auto.components.settings.accounts.search.5e2101f61f', 'Account location'),
    description: translate(
      'auto.components.settings.accounts.search.b84a5b0c8a',
      'Choose whether provider accounts are inspected and added on this device or in WSL.'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.accounts.search.06662af91e', 'account'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.593720c17f', 'location'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.bdbd1e668e', 'windows'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.0b4d948eb5', 'wsl'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.488a7e9206', 'linux'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.9f70aa706c', 'provider'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.e02c136ad0', 'auth')
    ]
  }
])

export const getAccountsCodexSearchEntries = createLocalizedCatalog(() => [
  {
    title: translate('auto.components.settings.accounts.search.54c541fc6e', 'Codex accounts'),
    description: translate(
      'auto.components.settings.accounts.search.b40d5b6570',
      'Optional account switching for Codex and live rate limit fetching.'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.accounts.search.70d1b8def5', 'codex'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.06662af91e', 'account'),
      ...translateSearchKeyword(
        'auto.components.settings.accounts.search.e949b08ffb',
        'rate limit'
      ),
      ...translateSearchKeyword(
        'auto.components.settings.accounts.search.86edc96bc9',
        'status bar'
      ),
      ...translateSearchKeyword('auto.components.settings.accounts.search.c759741d77', 'quota'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.f2d666a886', 'optional'),
      ...translateSearchKeyword(
        'auto.components.settings.accounts.search.77e32a2ad3',
        'reauthenticate'
      ),
      ...translateSearchKeyword('auto.components.settings.accounts.search.02c438bc7b', 'expired'),
      ...translateSearchKeyword(
        'auto.components.settings.accounts.search.042885c07c',
        'out of date'
      )
    ]
  },
  {
    targetSectionId: ACCOUNTS_SECTION_IDS.codex,
    title: translate('auto.components.settings.accounts.search.4518496456', 'Active Codex account'),
    description: translate(
      'auto.components.settings.accounts.search.87a4a8584e',
      'Choose which optional saved Codex account powers live quota reads.'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.accounts.search.70d1b8def5', 'codex'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.06662af91e', 'account'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.5b3f18ef4a', 'switch'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.8b06729e0f', 'active'),
      ...translateSearchKeyword(
        'auto.components.settings.accounts.search.86edc96bc9',
        'status bar'
      ),
      ...translateSearchKeyword('auto.components.settings.accounts.search.f2d666a886', 'optional'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.35b461d817', 'sign in')
    ]
  }
])

export const getAccountsOpencodeSearchEntries = createLocalizedCatalog(() => [
  {
    title: translate(
      'auto.components.settings.accounts.search.opencodeGoSavedLocal',
      'OpenCode Go saved value'
    ),
    description: translate(
      'auto.components.settings.accounts.search.opencodeGoSavedDescriptionLocal',
      'Delete an OpenCode Go key, cookie or workspace ID saved by an earlier build.'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.accounts.search.8dcbef1856', 'opencode', {
        aliases: ['go']
      }),
      ...translateSearchKeyword('auto.components.settings.accounts.search.3a9b6d2c4e', 'api key', {
        aliases: ['api', 'key']
      }),
      ...translateSearchKeyword('auto.components.settings.accounts.search.61f7d1fcbe', 'cookie'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.be8b621bdc', 'workspace')
    ]
  }
])

export const getAccountsGrokSearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: ACCOUNTS_SECTION_IDS.grok,
    title: translate(
      'auto.components.settings.accounts.search.grokSignInLocal',
      'Grok (xAI) sign-in'
    ),
    description: translate(
      'auto.components.settings.accounts.search.grokSignInDescriptionLocal',
      'Whether the Grok CLI is signed in on this computer (grok login).'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.accounts.search.d2c6a0e8f1', 'grok'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.c1b5f9d7e0', 'xai'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.b0a4e8c6d9', 'oauth'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.a9f3d7b5c8', 'login')
    ]
  }
])

export const getAccountsAntigravitySearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: ACCOUNTS_SECTION_IDS.antigravity,
    title: translate('accounts.antigravity.fd47b5a5dd', 'Antigravity accounts'),
    description: translate(
      'accounts.antigravity.searchDescription',
      'Save and select native agy Google accounts on the execution host.'
    ),
    keywords: [
      ...translateSearchKeyword('accounts.antigravity.keyword.antigravity', 'antigravity'),
      ...translateSearchKeyword('accounts.antigravity.keyword.agy', 'agy'),
      ...translateSearchKeyword('accounts.antigravity.keyword.google', 'google'),
      ...translateSearchKeyword('accounts.antigravity.keyword.accounts', 'accounts'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.a9f3d7b5c8', 'login'),
      ...translateSearchKeyword('accounts.antigravity.chatTitle', 'Antigravity Chat'),
      ...translateSearchKeyword('accounts.antigravity.terminalTitle', 'agy in the terminal')
    ]
  },
  {
    targetSectionId: 'accounts-antigravity-terminals',
    ...getRunningSessionSwitchSearchEntries().antigravity
  }
])

export const getAccountsCursorSearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: ACCOUNTS_SECTION_IDS.cursor,
    title: translate(
      'auto.components.settings.accounts.search.cursor.signInLocal',
      'Cursor sign-in'
    ),
    description: translate(
      'auto.components.settings.accounts.search.cursor.signInDescriptionLocal',
      'Whether a Cursor sign-in exists on this computer (cursor-agent login).'
    ),
    keywords: [
      ...translateSearchKeyword(
        'auto.components.settings.accounts.search.cursor.kw.cursor',
        'cursor'
      ),
      ...translateSearchKeyword('auto.components.settings.accounts.search.a9f3d7b5c8', 'login')
    ]
  }
])

export const getAccountsPaneSearchEntries = createLocalizedCatalog<SettingsSearchEntry[]>(() => [
  ...getAccountsLocationSearchEntries(),
  ...getAccountsClaudeSearchEntries(),
  ...getAccountsCodexSearchEntries(),
  ...getAccountsOpencodeSearchEntries(),
  ...getAccountsMiniMaxSearchEntries(),
  ...getAccountsGrokSearchEntries(),
  ...getAccountsAntigravitySearchEntries(),
  ...getAccountsCursorSearchEntries()
])
