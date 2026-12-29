export const MXXZZZ_RELAY_ID = 'mxxzzz'
export const MXXZZZ_API_BASE_URL = 'https://mxxzzz.com/v1'
export const MXXZZZ_BALANCE_ORIGIN = 'https://mxxzzz.com'

export type RelayProviderConfig = {
  id: string
  name: string
  /** OpenAI-compatible chat base, often ending in /v1. */
  apiBaseUrl: string
  /** Origin used for balance queries. mxxzzz billing lives on mxxzzz.com, not api.mxxzzz.com. */
  balanceOrigin: string
}

export type RelayKeySource = 'saved' | 'opencode' | null

export type RelayBalanceSnapshot = {
  remaining: number
  used: number | null
  total: number | null
  currencySymbol: string
  currencyCode: string | null
  source: 'new-api-token' | 'openai-billing'
}

export type RelayProviderStatus = {
  provider: RelayProviderConfig
  apiKeyConfigured: boolean
  keySource: RelayKeySource
  openCodeKeyAvailable: boolean
  balance: RelayBalanceSnapshot | null
  error: string | null
  updatedAt: number | null
}

export type RelayAccountsStatus = {
  providers: RelayProviderStatus[]
}

export const DEFAULT_MXXZZZ_PROVIDER: RelayProviderConfig = {
  id: MXXZZZ_RELAY_ID,
  name: 'mxxzzz',
  apiBaseUrl: MXXZZZ_API_BASE_URL,
  balanceOrigin: MXXZZZ_BALANCE_ORIGIN
}
