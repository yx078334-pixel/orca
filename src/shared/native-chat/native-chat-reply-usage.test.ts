import { describe, expect, it } from 'vitest'
import {
  claudeNativeChatReplyUsage,
  formatNativeChatReplyUsageValue,
  nativeChatReplyUsage,
  openCodeNativeChatReplyUsage,
  readCodexTranscriptReplyUsage
} from './native-chat-reply-usage'

describe('native chat reply usage', () => {
  it('keeps unreported fields absent so the footer can show an em dash', () => {
    expect(nativeChatReplyUsage({ model: 'gpt-5', inputTokens: 12 })).toEqual({
      model: 'gpt-5',
      inputTokens: 12
    })
    expect(formatNativeChatReplyUsageValue(undefined)).toBe('—')
    expect(formatNativeChatReplyUsageValue(0)).toBe('0')
  })

  it('reads Claude cache tokens from the assistant frame', () => {
    expect(
      claudeNativeChatReplyUsage({
        model: 'claude-opus-4-6',
        usage: {
          input_tokens: 100,
          output_tokens: 20,
          cache_read_input_tokens: 80,
          cache_creation_input_tokens: 5
        }
      })
    ).toEqual({
      model: 'claude-opus-4-6',
      inputTokens: 100,
      outputTokens: 20,
      cacheTokens: 85
    })
  })

  it('reads OpenCode per-message tokens without inventing missing cache', () => {
    expect(
      openCodeNativeChatReplyUsage({
        modelID: 'mxxzzz/gpt',
        tokens: { input: 40, output: 9 }
      })
    ).toEqual({
      model: 'mxxzzz/gpt',
      inputTokens: 40,
      outputTokens: 9
    })
  })

  it('reads Codex last_token_usage from a token_count line', () => {
    expect(
      readCodexTranscriptReplyUsage(
        JSON.stringify({
          type: 'event_msg',
          payload: {
            type: 'token_count',
            info: {
              model: 'gpt-5.4',
              last_token_usage: {
                input_tokens: 30,
                cached_input_tokens: 10,
                output_tokens: 7
              }
            }
          }
        })
      )
    ).toEqual({
      model: 'gpt-5.4',
      inputTokens: 30,
      outputTokens: 7,
      cacheTokens: 10
    })
  })
})
