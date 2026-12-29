// Kept free of decoders: isolated scanner workers load the stream readers that import this.
import type { NativeChatMessage } from '../../../shared/native-chat/native-chat-types'

/** One transcript line normally yields one message; a batching record (Muse retained frame) may yield several, in order. */
export type NativeChatDecodedLine = NativeChatMessage | readonly NativeChatMessage[] | null

export type NativeChatLineDecoder = (line: string, fallbackId: string) => NativeChatDecodedLine

export type NativeChatDecodedLineObserver = (
  line: string,
  fallbackId: string,
  offset: number,
  decoded: NativeChatDecodedLine
) => void

export function nativeChatDecodedMessages(
  decoded: NativeChatDecodedLine
): readonly NativeChatMessage[] {
  if (decoded === null) {
    return []
  }
  return 'role' in decoded ? [decoded] : decoded
}

/** Later Codex token_count rows re-emit the same assistant id with usage attached. */
export function rememberNativeChatDecodedMessage(
  messages: NativeChatMessage[],
  message: NativeChatMessage
): void {
  const index = messages.findIndex((entry) => entry.id === message.id)
  if (index !== -1) {
    messages[index] = message
    return
  }
  messages.push(message)
}
