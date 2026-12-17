import { translate } from '@/i18n/i18n'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'
import { translateSearchKeyword } from '../search/settings-search-keywords'

export const ACCOUNTS_MINIMAX_SECTION_ID = 'accounts-minimax'

export const getAccountsMiniMaxSearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: ACCOUNTS_MINIMAX_SECTION_ID,
    title: translate(
      'auto.components.settings.accounts.search.minimaxSavedLocal',
      'MiniMax saved value'
    ),
    description: translate(
      'auto.components.settings.accounts.search.minimaxSavedDescriptionLocal',
      'Delete a MiniMax cookie or API key saved by an earlier build.'
    ),
    keywords: [
      ...translateSearchKeyword('auto.components.settings.accounts.search.d16378a88f', 'minimax'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.61f7d1fcbe', 'cookie'),
      ...translateSearchKeyword('auto.components.settings.accounts.search.3a9b6d2c4e', 'api key', {
        aliases: ['api', 'key']
      })
    ]
  }
])
