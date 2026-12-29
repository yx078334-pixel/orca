import type { RelayBalanceSnapshot } from './relay-balance-types'

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function nestedData(value: unknown): Record<string, unknown> | null {
  const root = asRecord(value)
  if (!root) {
    return null
  }
  return asRecord(root.data) ?? root
}

export type NewApiStatus = {
  quotaPerUnit: number
  currencySymbol: string
  currencyCode: string | null
}

export function parseNewApiStatus(value: unknown): NewApiStatus | null {
  const data = nestedData(value)
  if (!data) {
    return null
  }
  const quotaPerUnit = finiteNumber(data.quota_per_unit ?? data.quotaPerUnit)
  if (quotaPerUnit === null || quotaPerUnit <= 0) {
    return null
  }
  const symbolRaw = data.currency_symbol ?? data.currencySymbol ?? data.custom_currency_symbol
  const currencySymbol = typeof symbolRaw === 'string' && symbolRaw.trim() ? symbolRaw.trim() : '¥'
  const codeRaw = data.currency ?? data.currency_code ?? data.quota_display_type
  const currencyCode = typeof codeRaw === 'string' && /^[A-Z]{3}$/.test(codeRaw) ? codeRaw : null
  return { quotaPerUnit, currencySymbol, currencyCode }
}

export function parseNewApiTokenUsage(
  value: unknown,
  status: NewApiStatus
): RelayBalanceSnapshot | null {
  const data = nestedData(value)
  if (!data) {
    return null
  }
  const available = finiteNumber(data.account_total_available ?? data.total_available)
  const used = finiteNumber(data.account_total_used ?? data.total_used)
  const granted = finiteNumber(data.account_total_granted ?? data.total_granted)
  if (available === null) {
    return null
  }
  return {
    remaining: available / status.quotaPerUnit,
    used: used === null ? null : used / status.quotaPerUnit,
    total: granted === null ? null : granted / status.quotaPerUnit,
    currencySymbol: status.currencySymbol,
    currencyCode: status.currencyCode,
    source: 'new-api-token'
  }
}

function money(value: unknown): number | null {
  const amount = finiteNumber(value)
  return amount === null ? null : amount
}

/** OpenAI-compatible / New API billing fallbacks. Ignore the mxxzzz placeholder hard limit of 100000000. */
export function parseOpenAiCompatibleBalance(payloads: {
  subscription?: unknown
  usage?: unknown
  creditGrants?: unknown
  balance?: unknown
}): RelayBalanceSnapshot | null {
  const subscription = nestedData(payloads.subscription)
  const usage = nestedData(payloads.usage)
  const grants = nestedData(payloads.creditGrants)
  const balance = nestedData(payloads.balance)

  const remaining =
    money(balance?.balance) ??
    money(balance?.total_available) ??
    money(grants?.total_available) ??
    money(subscription?.balance)
  const hardLimit = money(subscription?.hard_limit_usd ?? subscription?.system_hard_limit_usd)
  const usedCents = money(usage?.total_usage)
  const used = usedCents === null ? money(subscription?.total_usage) : usedCents / 100

  if (remaining === null && hardLimit === null) {
    return null
  }
  // mxxzzz's /v1/dashboard/billing/subscription reports a bogus 100000000 placeholder.
  if (remaining === null && hardLimit === 100_000_000) {
    return null
  }
  const total = hardLimit !== null && hardLimit !== 100_000_000 ? hardLimit : null
  const resolvedRemaining =
    remaining ?? (total !== null && used !== null ? Math.max(total - used, 0) : null)
  if (resolvedRemaining === null) {
    return null
  }
  return {
    remaining: resolvedRemaining,
    used,
    total,
    currencySymbol: '$',
    currencyCode: 'USD',
    source: 'openai-billing'
  }
}

export function formatRelayBalanceAmount(amount: number, snapshot: RelayBalanceSnapshot): string {
  const rounded = amount.toFixed(2)
  if (snapshot.currencyCode) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: snapshot.currencyCode
      }).format(amount)
    } catch {
      // Fall through to the provider symbol when the code is not an ISO currency.
    }
  }
  return `${snapshot.currencySymbol}${rounded}`
}
