import { useTranslate } from '@/i18n/use-translate'
import type { NativeChatComposerNotice } from '../composer/controls/native-chat-composer-notice'
import type { NativeChatHostOutage } from './use-native-chat-host-outage'

// Why: no reconnect action — explicit remote-host connect is removed in this build.
export function useNativeChatHostOutageNotice(
  outage: NativeChatHostOutage | null
): NativeChatComposerNotice | null {
  const t = useTranslate()
  if (!outage) {
    return null
  }
  const offline = outage.kind === 'offline'
  return {
    key: 'host-outage',
    kind: 'host',
    tone: offline ? 'warning' : 'muted',
    text: offline
      ? t('components.native-chat.hostOutage.offline', '{{hostName}} is offline', {
          hostName: outage.hostLabel
        })
      : t('components.native-chat.hostOutage.reconnecting', '{{hostName}} is reconnecting…', {
          hostName: outage.hostLabel
        })
  }
}
