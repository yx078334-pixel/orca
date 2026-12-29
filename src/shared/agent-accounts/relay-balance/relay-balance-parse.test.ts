import { describe, expect, it } from 'vitest'
import { readOpenCodeRelayApiKey } from './opencode-relay-key'
import {
  parseNewApiStatus,
  parseNewApiTokenUsage,
  parseOpenAiCompatibleBalance
} from './relay-balance-parse'
import { relayBalanceOrigin } from './relay-balance-url'
import { DEFAULT_MXXZZZ_PROVIDER } from './relay-balance-types'

describe('relay balance parsing', () => {
  it('converts mxxzzz quota units with quota_per_unit from /api/status', () => {
    const status = parseNewApiStatus({ quota_per_unit: 500000, currency_symbol: '¥' })
    expect(status).toEqual({ quotaPerUnit: 500000, currencySymbol: '¥', currencyCode: null })
    expect(
      parseNewApiTokenUsage(
        {
          account_total_available: 329556974,
          account_total_used: 680443026,
          account_total_granted: 1010000000
        },
        status!
      )
    ).toEqual({
      remaining: 659.113948,
      used: 1360.886052,
      total: 2020,
      currencySymbol: '¥',
      currencyCode: null,
      source: 'new-api-token'
    })
  })

  it('rejects the mxxzzz subscription placeholder and keeps other OpenAI balances', () => {
    expect(
      parseOpenAiCompatibleBalance({
        subscription: { hard_limit_usd: 100000000 }
      })
    ).toBeNull()
    expect(
      parseOpenAiCompatibleBalance({
        subscription: { hard_limit_usd: 20 },
        usage: { total_usage: 250 }
      })
    ).toMatchObject({ remaining: 17.5, used: 2.5, total: 20, source: 'openai-billing' })
  })

  it('queries mxxzzz.com for balance even when the chat base is api.mxxzzz.com', () => {
    expect(
      relayBalanceOrigin({
        apiBaseUrl: 'https://api.mxxzzz.com/v1',
        balanceOrigin: 'https://api.mxxzzz.com'
      })
    ).toBe('https://mxxzzz.com')
  })

  it('reads providers.*.settings.apiKey and provider.*.options.apiKey', () => {
    expect(
      readOpenCodeRelayApiKey(
        {
          providers: {
            'mxxzzz-Hermes': { settings: { apiKey: 'sk-live-hermes' } }
          }
        },
        DEFAULT_MXXZZZ_PROVIDER
      )
    ).toEqual({ apiKey: 'sk-live-hermes', providerId: 'mxxzzz-Hermes' })
    expect(
      readOpenCodeRelayApiKey(
        {
          provider: {
            other: { options: { apiKey: 'sk-other', baseURL: 'https://mxxzzz.com/v1' } }
          }
        },
        DEFAULT_MXXZZZ_PROVIDER
      )
    ).toEqual({ apiKey: 'sk-other', providerId: 'other' })
  })
})
