import { MXXZZZ_BALANCE_ORIGIN, type RelayProviderConfig } from './relay-balance-types'

const MXXZZZ_HOSTS = new Set(['mxxzzz.com', 'www.mxxzzz.com', 'api.mxxzzz.com'])

export function normalizeRelayOrigin(value: string): string | null {
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null
    }
    if (url.username || url.password) {
      return null
    }
    return url.origin
  } catch {
    return null
  }
}

export function normalizeRelayApiBaseUrl(value: string): string | null {
  try {
    const url = new URL(value.trim())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null
    }
    if (url.username || url.password) {
      return null
    }
    const path = url.pathname.replace(/\/+$/, '')
    return `${url.origin}${path}`
  } catch {
    return null
  }
}

/** Balance queries for mxxzzz always go to https://mxxzzz.com, never api.mxxzzz.com. */
export function relayBalanceOrigin(
  provider: Pick<RelayProviderConfig, 'apiBaseUrl' | 'balanceOrigin'>
): string {
  const configured = normalizeRelayOrigin(provider.balanceOrigin)
  const fromApi = normalizeRelayOrigin(provider.apiBaseUrl)
  const origin = configured ?? fromApi
  if (!origin) {
    return MXXZZZ_BALANCE_ORIGIN
  }
  const host = new URL(origin).hostname.toLowerCase()
  return MXXZZZ_HOSTS.has(host) ? MXXZZZ_BALANCE_ORIGIN : origin
}

export function relayIdFromName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug.slice(0, 64) || 'relay'
}
