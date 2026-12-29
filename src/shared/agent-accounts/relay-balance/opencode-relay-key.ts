export type OpenCodeRelayKeyMatch = {
  apiKey: string
  providerId: string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function readApiKey(entry: Record<string, unknown>): string | null {
  const settings = asRecord(entry.settings)
  const options = asRecord(entry.options)
  const candidates = [settings?.apiKey, options?.apiKey, entry.apiKey]
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim()
      if (trimmed && !/[\r\n]/.test(trimmed)) {
        return trimmed
      }
    }
  }
  return null
}

function readBaseUrl(entry: Record<string, unknown>): string | null {
  const settings = asRecord(entry.settings)
  const options = asRecord(entry.options)
  const candidates = [
    settings?.baseURL,
    settings?.baseUrl,
    options?.baseURL,
    options?.baseUrl,
    entry.baseURL,
    entry.baseUrl
  ]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim()
    }
  }
  return null
}

function hostOf(value: string | null): string | null {
  if (!value) {
    return null
  }
  try {
    return new URL(value).hostname.toLowerCase()
  } catch {
    return null
  }
}

function providerMaps(config: Record<string, unknown>): Record<string, unknown>[] {
  const maps: Record<string, unknown>[] = []
  const providers = asRecord(config.providers)
  const provider = asRecord(config.provider)
  if (providers) {
    maps.push(providers)
  }
  if (provider) {
    maps.push(provider)
  }
  return maps
}

function idMatches(providerId: string, relayId: string, relayName: string): boolean {
  const id = providerId.toLowerCase()
  const relay = relayId.toLowerCase()
  const name = relayName.toLowerCase()
  return id === relay || id.startsWith(`${relay}-`) || id.includes(relay) || id.includes(name)
}

/** Read a relay key from OpenCode config without returning unrelated provider secrets. */
export function readOpenCodeRelayApiKey(
  config: unknown,
  relay: { id: string; name: string; apiBaseUrl: string; balanceOrigin: string }
): OpenCodeRelayKeyMatch | null {
  const root = asRecord(config)
  if (!root) {
    return null
  }
  const relayHosts = new Set(
    [hostOf(relay.apiBaseUrl), hostOf(relay.balanceOrigin)].filter((host): host is string =>
      Boolean(host)
    )
  )
  if (relay.id === 'mxxzzz') {
    relayHosts.add('mxxzzz.com')
    relayHosts.add('api.mxxzzz.com')
    relayHosts.add('www.mxxzzz.com')
  }

  let hostMatch: OpenCodeRelayKeyMatch | null = null
  for (const map of providerMaps(root)) {
    for (const [providerId, raw] of Object.entries(map)) {
      const entry = asRecord(raw)
      if (!entry) {
        continue
      }
      const apiKey = readApiKey(entry)
      if (!apiKey) {
        continue
      }
      if (idMatches(providerId, relay.id, relay.name)) {
        return { apiKey, providerId }
      }
      const host = hostOf(readBaseUrl(entry))
      if (!hostMatch && host && relayHosts.has(host)) {
        hostMatch = { apiKey, providerId }
      }
    }
  }
  return hostMatch
}
