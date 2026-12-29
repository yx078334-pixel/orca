import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  DEFAULT_MXXZZZ_PROVIDER,
  type RelayProviderConfig
} from '#shared/agent-accounts/relay-balance/relay-balance-types'
import {
  normalizeRelayApiBaseUrl,
  normalizeRelayOrigin,
  relayBalanceOrigin,
  relayIdFromName
} from '#shared/agent-accounts/relay-balance/relay-balance-url'
import { ensureOrcaUserDir, orcaUserDir } from '../credentials/orca-user-directory'

const FILE_NAME = 'relay-providers.json'
const MAX_PROVIDERS = 20

function providersPath(): string {
  return join(orcaUserDir(), FILE_NAME)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function normalizeRelayProvider(value: unknown): RelayProviderConfig | null {
  const record = asRecord(value)
  if (!record) {
    return null
  }
  const name = typeof record.name === 'string' ? record.name.trim() : ''
  const apiBaseUrl =
    typeof record.apiBaseUrl === 'string' ? normalizeRelayApiBaseUrl(record.apiBaseUrl) : null
  if (!name || !apiBaseUrl) {
    return null
  }
  const id =
    typeof record.id === 'string' && record.id.trim()
      ? relayIdFromName(record.id)
      : relayIdFromName(name)
  const balanceOrigin =
    (typeof record.balanceOrigin === 'string'
      ? normalizeRelayOrigin(record.balanceOrigin)
      : null) ?? relayBalanceOrigin({ apiBaseUrl, balanceOrigin: apiBaseUrl })
  return { id, name: name.slice(0, 80), apiBaseUrl, balanceOrigin }
}

function withDefaultMxxzzz(providers: RelayProviderConfig[]): RelayProviderConfig[] {
  if (providers.some((provider) => provider.id === DEFAULT_MXXZZZ_PROVIDER.id)) {
    return providers.map((provider) =>
      provider.id === DEFAULT_MXXZZZ_PROVIDER.id
        ? {
            ...provider,
            balanceOrigin: relayBalanceOrigin(provider)
          }
        : provider
    )
  }
  return [DEFAULT_MXXZZZ_PROVIDER, ...providers]
}

export async function readRelayProviders(): Promise<RelayProviderConfig[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(providersPath(), 'utf8'))
    const list = Array.isArray(parsed) ? parsed : asRecord(parsed)?.providers
    if (!Array.isArray(list)) {
      return [DEFAULT_MXXZZZ_PROVIDER]
    }
    const providers = list.flatMap((entry) => {
      const provider = normalizeRelayProvider(entry)
      return provider ? [provider] : []
    })
    return withDefaultMxxzzz(providers).slice(0, MAX_PROVIDERS)
  } catch {
    return [DEFAULT_MXXZZZ_PROVIDER]
  }
}

export async function writeRelayProviders(
  providers: readonly RelayProviderConfig[]
): Promise<void> {
  await ensureOrcaUserDir()
  const normalized = withDefaultMxxzzz(
    providers.flatMap((entry) => {
      const provider = normalizeRelayProvider(entry)
      return provider ? [provider] : []
    })
  ).slice(0, MAX_PROVIDERS)
  await writeFile(providersPath(), `${JSON.stringify({ providers: normalized }, null, 2)}\n`, {
    mode: 0o600
  })
}

export async function upsertRelayProvider(input: unknown): Promise<RelayProviderConfig[]> {
  const provider = normalizeRelayProvider(input)
  if (!provider) {
    throw new Error('Relay name and HTTPS API base URL are required')
  }
  const current = await readRelayProviders()
  const next = current.some((entry) => entry.id === provider.id)
    ? current.map((entry) => (entry.id === provider.id ? provider : entry))
    : [...current, provider]
  await writeRelayProviders(next)
  return readRelayProviders()
}

export async function removeRelayProvider(id: string): Promise<RelayProviderConfig[]> {
  if (id === DEFAULT_MXXZZZ_PROVIDER.id) {
    throw new Error('The mxxzzz relay stays available')
  }
  const next = (await readRelayProviders()).filter((provider) => provider.id !== id)
  await writeRelayProviders(next)
  return readRelayProviders()
}
