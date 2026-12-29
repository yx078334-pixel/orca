import {
  parseNewApiStatus,
  parseNewApiTokenUsage,
  parseOpenAiCompatibleBalance
} from '#shared/agent-accounts/relay-balance/relay-balance-parse'
import type {
  RelayBalanceSnapshot,
  RelayProviderConfig
} from '#shared/agent-accounts/relay-balance/relay-balance-types'
import { relayBalanceOrigin } from '#shared/agent-accounts/relay-balance/relay-balance-url'
import { getMainHttpClient } from '../network/http-client'

const REQUEST_TIMEOUT_MS = 15_000

async function getJson(
  url: string,
  apiKey: string | null,
  signal: AbortSignal
): Promise<{ ok: boolean; status: number; body: unknown }> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`
  }
  const response = await getMainHttpClient().fetch(url, {
    method: 'GET',
    headers,
    redirect: 'error',
    credentials: 'omit',
    signal
  })
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  return { ok: response.ok, status: response.status, body }
}

function apiRoot(provider: RelayProviderConfig): string {
  return provider.apiBaseUrl.replace(/\/+$/, '')
}

export async function fetchRelayBalance(
  provider: RelayProviderConfig,
  apiKey: string,
  signal?: AbortSignal
): Promise<RelayBalanceSnapshot> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  const origin = relayBalanceOrigin(provider)

  try {
    const [usage, status] = await Promise.all([
      getJson(`${origin}/api/usage/token/`, apiKey, requestSignal),
      getJson(`${origin}/api/status`, null, requestSignal)
    ])
    const parsedStatus = status.ok ? parseNewApiStatus(status.body) : null
    const parsedUsage =
      usage.ok && parsedStatus ? parseNewApiTokenUsage(usage.body, parsedStatus) : null
    if (parsedUsage) {
      return parsedUsage
    }
  } catch {
    // Fall through to OpenAI-compatible billing endpoints.
  }

  const root = apiRoot(provider)
  const billingRoot = root.endsWith('/v1') ? root : `${origin}/v1`
  const endpoints = {
    subscription: `${billingRoot}/dashboard/billing/subscription`,
    usage: `${billingRoot}/dashboard/billing/usage`,
    creditGrants: `${billingRoot}/dashboard/billing/credit_grants`,
    balance: `${billingRoot}/dashboard/balance`
  }
  const settled = await Promise.all(
    Object.values(endpoints).map(async (url) => {
      try {
        return await getJson(url, apiKey, requestSignal)
      } catch {
        return { ok: false, status: 0, body: null }
      }
    })
  )
  const fallback = parseOpenAiCompatibleBalance({
    subscription: settled[0]?.ok ? settled[0].body : undefined,
    usage: settled[1]?.ok ? settled[1].body : undefined,
    creditGrants: settled[2]?.ok ? settled[2].body : undefined,
    balance: settled[3]?.ok ? settled[3].body : undefined
  })
  if (fallback) {
    return fallback
  }
  throw new Error('Relay balance is unavailable')
}
