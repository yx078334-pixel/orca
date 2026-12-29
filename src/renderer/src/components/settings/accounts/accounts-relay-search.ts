import type { SettingsSearchEntry } from '../search/settings-search'
import { translate } from '@/i18n/i18n'
import { searchKeywords } from '../search/settings-search-keywords'
import { createLocalizedCatalog } from '@/i18n/localized-catalog'

export const ACCOUNTS_RELAY_SECTION_ID = 'accounts-api-relays'

export const getAccountsRelaySearchEntries = createLocalizedCatalog(() => [
  {
    targetSectionId: ACCOUNTS_RELAY_SECTION_ID,
    title: translate('auto.components.settings.accounts.search.relay.title', 'API relays'),
    description: translate(
      'auto.components.settings.accounts.search.relay.description',
      'Show remaining balance for mxxzzz and other OpenAI-compatible New API relays.'
    ),
    keywords: searchKeywords([
      ['auto.components.settings.accounts.search.relay.kw.mxxzzz', 'mxxzzz'],
      ['auto.components.settings.accounts.search.relay.kw.relay', 'relay'],
      ['auto.components.settings.accounts.search.relay.kw.balance', 'balance'],
      ['auto.components.settings.accounts.search.relay.kw.newapi', 'new api']
    ])
  } satisfies SettingsSearchEntry
])
