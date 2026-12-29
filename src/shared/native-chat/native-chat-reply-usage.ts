/** Per-reply accounting shown under an assistant message. Absent fields were not reported. */
export type NativeChatReplyUsage = {
  model?: string
  inputTokens?: number
  outputTokens?: number
  cacheTokens?: number
}

const MAX_MODEL_CHARS = 256

function finiteCount(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined
}

function modelId(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed.length <= MAX_MODEL_CHARS ? trimmed : undefined
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function firstCount(record: Record<string, unknown>, keys: readonly string[]): number | undefined {
  for (const key of keys) {
    const count = finiteCount(record[key])
    if (count !== undefined) {
      return count
    }
  }
  return undefined
}

/** Keep only reported fields so a later footer can print — instead of a fake zero. */
export function nativeChatReplyUsage(input: {
  model?: unknown
  inputTokens?: unknown
  outputTokens?: unknown
  cacheTokens?: unknown
  cacheReadTokens?: unknown
  cacheCreationTokens?: unknown
}): NativeChatReplyUsage | undefined {
  const model = modelId(input.model)
  const inputTokens = finiteCount(input.inputTokens)
  const outputTokens = finiteCount(input.outputTokens)
  const cacheRead = finiteCount(input.cacheReadTokens)
  const cacheCreation = finiteCount(input.cacheCreationTokens)
  const cacheTokens =
    finiteCount(input.cacheTokens) ??
    (cacheRead !== undefined || cacheCreation !== undefined
      ? (cacheRead ?? 0) + (cacheCreation ?? 0)
      : undefined)
  if (
    model === undefined &&
    inputTokens === undefined &&
    outputTokens === undefined &&
    cacheTokens === undefined
  ) {
    return undefined
  }
  return {
    ...(model ? { model } : {}),
    ...(inputTokens !== undefined ? { inputTokens } : {}),
    ...(outputTokens !== undefined ? { outputTokens } : {}),
    ...(cacheTokens !== undefined ? { cacheTokens } : {})
  }
}

export function claudeNativeChatReplyUsage(message: unknown): NativeChatReplyUsage | undefined {
  const record = asRecord(message)
  if (!record) {
    return undefined
  }
  const usage = asRecord(record.usage)
  return nativeChatReplyUsage({
    model: record.model,
    inputTokens: usage?.input_tokens,
    outputTokens: usage?.output_tokens,
    cacheReadTokens: usage?.cache_read_input_tokens,
    cacheCreationTokens: usage?.cache_creation_input_tokens
  })
}

export function openCodeNativeChatReplyUsage(record: unknown): NativeChatReplyUsage | undefined {
  const data = asRecord(record)
  if (!data) {
    return undefined
  }
  const tokens = asRecord(data.tokens)
  const cache = asRecord(tokens?.cache)
  const modelObject = asRecord(data.model)
  return nativeChatReplyUsage({
    model: data.modelID ?? data.modelId ?? modelObject?.modelID ?? modelObject?.id ?? data.model,
    inputTokens: tokens?.input,
    outputTokens: tokens?.output,
    cacheReadTokens: cache?.read,
    cacheCreationTokens: cache?.write
  })
}

export function grokNativeChatReplyUsage(record: unknown): NativeChatReplyUsage | undefined {
  const data = asRecord(record)
  if (!data) {
    return undefined
  }
  const message = asRecord(data.message) ?? data
  const usage = asRecord(message.usage) ?? asRecord(data.usage)
  return nativeChatReplyUsage({
    model: message.model ?? data.model,
    inputTokens: usage?.input_tokens ?? usage?.inputTokens,
    outputTokens: usage?.output_tokens ?? usage?.outputTokens,
    cacheReadTokens: usage?.cache_read_input_tokens ?? usage?.cacheReadInputTokens,
    cacheCreationTokens: usage?.cache_creation_input_tokens ?? usage?.cacheCreationInputTokens
  })
}

export function codexNativeChatReplyUsage(
  usage: unknown,
  model?: unknown
): NativeChatReplyUsage | undefined {
  const record = asRecord(usage)
  if (!record) {
    return nativeChatReplyUsage({ model })
  }
  return nativeChatReplyUsage({
    model,
    inputTokens: firstCount(record, ['inputTokens', 'input_tokens']),
    outputTokens: firstCount(record, ['outputTokens', 'output_tokens']),
    cacheReadTokens: firstCount(record, [
      'cachedInputTokens',
      'cached_input_tokens',
      'cacheReadInputTokens',
      'cache_read_input_tokens'
    ]),
    cacheCreationTokens: firstCount(record, [
      'cacheWriteTokens',
      'cache_write_input_tokens',
      'cacheCreationInputTokens',
      'cache_creation_input_tokens'
    ])
  })
}

export function readCodexTranscriptReplyUsage(line: string): NativeChatReplyUsage | undefined {
  let parsed: unknown
  try {
    parsed = JSON.parse(line)
  } catch {
    return undefined
  }
  const record = asRecord(parsed)
  const payload = asRecord(record?.payload)
  if (record?.type !== 'event_msg' || payload?.type !== 'token_count') {
    return undefined
  }
  const info = asRecord(payload.info)
  if (!info) {
    return undefined
  }
  return (
    codexNativeChatReplyUsage(info.last_token_usage, info.model ?? payload.model) ??
    nativeChatReplyUsage({ model: info.model ?? payload.model })
  )
}

export function formatNativeChatReplyUsageValue(value: number | undefined): string {
  return value === undefined ? '—' : String(value)
}

export function mergeNativeChatReplyUsage(
  current: NativeChatReplyUsage | undefined,
  incoming: NativeChatReplyUsage | undefined
): NativeChatReplyUsage | undefined {
  if (!incoming) {
    return current
  }
  if (!current) {
    return incoming
  }
  return {
    ...((incoming.model ?? current.model) ? { model: incoming.model ?? current.model } : {}),
    ...(incoming.inputTokens !== undefined || current.inputTokens !== undefined
      ? { inputTokens: incoming.inputTokens ?? current.inputTokens }
      : {}),
    ...(incoming.outputTokens !== undefined || current.outputTokens !== undefined
      ? { outputTokens: incoming.outputTokens ?? current.outputTokens }
      : {}),
    ...(incoming.cacheTokens !== undefined || current.cacheTokens !== undefined
      ? { cacheTokens: incoming.cacheTokens ?? current.cacheTokens }
      : {})
  }
}
