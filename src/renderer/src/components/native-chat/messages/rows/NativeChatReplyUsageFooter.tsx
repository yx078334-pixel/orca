import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatMessage } from '#shared/native-chat/native-chat-types'
import {
  formatNativeChatReplyUsageValue,
  nativeChatReplyUsage
} from '#shared/native-chat/native-chat-reply-usage'

export function NativeChatReplyUsageFooter({
  message
}: {
  message: NativeChatMessage
}): React.JSX.Element | null {
  const t = useTranslate()
  if (message.role !== 'assistant') {
    return null
  }
  const usage =
    message.replyUsage ??
    nativeChatReplyUsage({
      model: message.model,
      inputTokens: message.usage?.inputTokens,
      outputTokens: message.usage?.outputTokens,
      cacheReadTokens: message.usage?.cacheReadInputTokens,
      cacheCreationTokens: message.usage?.cacheCreationInputTokens
    })
  const model = usage?.model ?? message.model
  return (
    <p data-native-chat-find-skip className="mt-2 text-xs tabular-nums text-chat-foreground-faint">
      {t('components.native-chat.replyUsage.model', 'Model {{model}}', {
        model: model ?? '—'
      })}
      {' · '}
      {t('components.native-chat.replyUsage.input', 'In {{value}}', {
        value: formatNativeChatReplyUsageValue(usage?.inputTokens)
      })}
      {' · '}
      {t('components.native-chat.replyUsage.output', 'Out {{value}}', {
        value: formatNativeChatReplyUsageValue(usage?.outputTokens)
      })}
      {' · '}
      {t('components.native-chat.replyUsage.cache', 'Cache {{value}}', {
        value: formatNativeChatReplyUsageValue(usage?.cacheTokens)
      })}
    </p>
  )
}
