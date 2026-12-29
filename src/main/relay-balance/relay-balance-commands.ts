import type {
  RelayAccountsStatus,
  RelayProviderStatus
} from '#shared/agent-accounts/relay-balance/relay-balance-types'
import { fetchRelayBalance } from './relay-balance-fetcher'
import { clearRelayApiKey, readSavedRelayApiKey, saveRelayApiKey } from './relay-api-key-store'
import { readOpenCodeRelayKey } from './opencode-relay-key-reader'
import {
  readRelayProviders,
  removeRelayProvider,
  upsertRelayProvider
} from './relay-provider-store'

const lastBalance = new Map<
  string,
  { balance: RelayProviderStatus['balance']; updatedAt: number }
>()

async function resolveKey(providerId: string): Promise<{
  apiKey: string | null
  source: RelayProviderStatus['keySource']
  openCodeKeyAvailable: boolean
}> {
  const providers = await readRelayProviders()
  const provider = providers.find((entry) => entry.id === providerId)
  const saved = await readSavedRelayApiKey(providerId)
  const openCode = provider ? await readOpenCodeRelayKey(provider) : null
  if (saved) {
    return { apiKey: saved, source: 'saved', openCodeKeyAvailable: openCode !== null }
  }
  if (openCode) {
    return { apiKey: openCode.apiKey, source: 'opencode', openCodeKeyAvailable: true }
  }
  return { apiKey: null, source: null, openCodeKeyAvailable: false }
}

async function statusFor(
  provider: RelayProviderStatus['provider'],
  refresh: boolean
): Promise<RelayProviderStatus> {
  const key = await resolveKey(provider.id)
  const cached = lastBalance.get(provider.id) ?? null
  if (!refresh) {
    return {
      provider,
      apiKeyConfigured: key.apiKey !== null,
      keySource: key.source,
      openCodeKeyAvailable: key.openCodeKeyAvailable,
      balance: cached?.balance ?? null,
      error: null,
      updatedAt: cached?.updatedAt ?? null
    }
  }
  if (!key.apiKey) {
    return {
      provider,
      apiKeyConfigured: false,
      keySource: null,
      openCodeKeyAvailable: key.openCodeKeyAvailable,
      balance: cached?.balance ?? null,
      error: 'Add an API key or configure one in OpenCode.',
      updatedAt: cached?.updatedAt ?? null
    }
  }
  try {
    const balance = await fetchRelayBalance(provider, key.apiKey)
    const updatedAt = Date.now()
    lastBalance.set(provider.id, { balance, updatedAt })
    return {
      provider,
      apiKeyConfigured: true,
      keySource: key.source,
      openCodeKeyAvailable: key.openCodeKeyAvailable,
      balance,
      error: null,
      updatedAt
    }
  } catch {
    return {
      provider,
      apiKeyConfigured: true,
      keySource: key.source,
      openCodeKeyAvailable: key.openCodeKeyAvailable,
      balance: cached?.balance ?? null,
      error: 'Could not refresh the relay balance.',
      updatedAt: cached?.updatedAt ?? null
    }
  }
}

export async function getRelayAccountsStatus(refresh = false): Promise<RelayAccountsStatus> {
  const providers = await readRelayProviders()
  return {
    providers: await Promise.all(providers.map((provider) => statusFor(provider, refresh)))
  }
}

export async function refreshRelayBalance(providerId?: string): Promise<RelayAccountsStatus> {
  const providers = await readRelayProviders()
  return {
    providers: await Promise.all(
      providers.map((provider) =>
        statusFor(provider, providerId === undefined || provider.id === providerId)
      )
    )
  }
}

export async function saveRelayProviderApiKey(
  providerId: string,
  apiKey: unknown
): Promise<RelayAccountsStatus> {
  if (typeof apiKey !== 'string') {
    throw new Error('API key must be a string')
  }
  await saveRelayApiKey(providerId, apiKey)
  return refreshRelayBalance(providerId)
}

export async function clearRelayProviderApiKey(providerId: string): Promise<RelayAccountsStatus> {
  await clearRelayApiKey(providerId)
  lastBalance.delete(providerId)
  return getRelayAccountsStatus(false)
}

export async function saveRelayProvider(input: unknown): Promise<RelayAccountsStatus> {
  await upsertRelayProvider(input)
  return getRelayAccountsStatus(false)
}

export async function deleteRelayProvider(providerId: string): Promise<RelayAccountsStatus> {
  await clearRelayApiKey(providerId)
  lastBalance.delete(providerId)
  await removeRelayProvider(providerId)
  return getRelayAccountsStatus(false)
}
