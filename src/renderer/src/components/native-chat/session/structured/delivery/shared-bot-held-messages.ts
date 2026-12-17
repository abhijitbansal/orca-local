// Shared agents' cloud-held messages are gone with the cloud relay; only the new-chat placeholder
// rule survives, so the transcript hooks keep one answer for "is this chat readable from its host".
import { isSharedBotNewChatId } from '../../../../../../../shared/bots/shared-bot-hosts'
import type { StructuredAgentSessionOptimisticMessage } from '../../../../../../../shared/agent-session/view/structured-agent-session-message-projection'
import type { RuntimeClientTarget } from '../../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { NativeChatDeliveryNotice } from '../../../messages/rows/NativeChatMessageRow'

export type SharedBotHeldMessages = {
  messages: readonly StructuredAgentSessionOptimisticMessage[]
  notices: ReadonlyMap<string, NativeChatDeliveryNotice>
  /** False for a new chat's placeholder: nothing of it is read from its host. */
  readable: boolean
}

const READABLE: SharedBotHeldMessages = { messages: [], notices: new Map(), readable: true }
const PLACEHOLDER: SharedBotHeldMessages = { ...READABLE, readable: false }

export function useSharedBotHeldMessages(
  _target: RuntimeClientTarget,
  sessionId: string
): SharedBotHeldMessages {
  return isSharedBotNewChatId(sessionId) ? PLACEHOLDER : READABLE
}
