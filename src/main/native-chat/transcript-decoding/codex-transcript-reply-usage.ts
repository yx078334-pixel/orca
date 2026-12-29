import type { NativeChatLineDecoder } from './transcript-decoded-line'
import { nativeChatDecodedMessages } from './transcript-decoded-line'
import { decodeCodexTranscriptLine } from './transcript-line-decoders-codex'
import {
  mergeNativeChatReplyUsage,
  readCodexTranscriptReplyUsage
} from '#shared/native-chat/native-chat-reply-usage'
import type { NativeChatMessage } from '#shared/native-chat/native-chat-types'

/** Stamp Codex token_count onto the preceding assistant row and re-emit that id so merges keep it. */
export function decodeCodexTranscriptLineWithReplyUsage(): NativeChatLineDecoder {
  let lastAssistant: NativeChatMessage | null = null
  return (line, fallbackId) => {
    const usage = readCodexTranscriptReplyUsage(line)
    if (usage && lastAssistant) {
      const replyUsage = mergeNativeChatReplyUsage(lastAssistant.replyUsage, usage)
      lastAssistant = {
        ...lastAssistant,
        ...(replyUsage?.model ? { model: replyUsage.model } : {}),
        ...(replyUsage ? { replyUsage } : {})
      }
      return lastAssistant
    }
    const decoded = decodeCodexTranscriptLine(line, fallbackId)
    const assistant = nativeChatDecodedMessages(decoded)
      .toReversed()
      .find((message) => message.role === 'assistant')
    if (assistant) {
      lastAssistant = assistant
    }
    return decoded
  }
}
