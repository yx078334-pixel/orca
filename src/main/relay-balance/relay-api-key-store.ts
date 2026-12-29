import { createEncryptedApiKeyFileStore } from '../credentials/encrypted-api-key-file-store'

const stores = new Map<string, ReturnType<typeof createEncryptedApiKeyFileStore>>()

function storeFor(providerId: string) {
  const existing = stores.get(providerId)
  if (existing) {
    return existing
  }
  const created = createEncryptedApiKeyFileStore({
    fileName: `relay-api-key-${providerId}.enc`,
    envelopePrefix: `orca-relay-api-key:${providerId}:v1:`,
    providerLabel: 'API relay',
    logScope: 'relay-balance'
  })
  stores.set(providerId, created)
  return created
}

export function readSavedRelayApiKey(providerId: string): Promise<string | null> {
  return storeFor(providerId).read()
}

export async function saveRelayApiKey(providerId: string, key: string): Promise<void> {
  const trimmed = key.trim()
  if (!trimmed) {
    throw new Error('API key is required')
  }
  if (/[\r\n]/.test(trimmed)) {
    throw new Error('API key must be a single line')
  }
  await storeFor(providerId).save(trimmed)
}

export function clearRelayApiKey(providerId: string): Promise<void> {
  return storeFor(providerId).clear()
}
