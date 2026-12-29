import { z } from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export const RelayProviderIdParams = lazyZodSchema(() =>
  z.strictObject({
    providerId: z.string().trim().min(1).max(64)
  })
)

export const RelaySaveApiKeyParams = lazyZodSchema(() =>
  z.strictObject({
    providerId: z.string().trim().min(1).max(64),
    apiKey: z.string().trim().min(1).max(4_096)
  })
)

export const RelaySaveProviderParams = lazyZodSchema(() =>
  z.strictObject({
    id: z.string().trim().min(1).max(64).optional(),
    name: z.string().trim().min(1).max(80),
    apiBaseUrl: z.string().trim().min(1).max(500),
    balanceOrigin: z.string().trim().min(1).max(500).optional()
  })
)

export const RelayRefreshParams = lazyZodSchema(() =>
  z.strictObject({
    providerId: z.string().trim().min(1).max(64).optional()
  })
)
