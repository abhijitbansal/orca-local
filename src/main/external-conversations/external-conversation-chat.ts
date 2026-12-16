// Local-only: the in-process chat controls bots use. The connector half (deliveries, turn news for an
// outside conversation) is removed.
import { randomUUID } from 'node:crypto'
import type { AgentSessionMutationEnvelope } from '../../shared/agent-session/agent-session-wire'
import { computeAgentSessionPayloadFingerprint } from '../../shared/agent-session/lifecycle/operations/agent-session-mutation-envelope'
import { createStructuredAgentSessionOperationId } from '../../shared/agent-session/lifecycle/operations/structured-agent-session-mutation'
import type { StructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-host'
import {
  getStructuredAgentSessionHost,
  onStructuredAgentSessionHostChanged
} from '../native-chat/agent-session-wire/host/structured-agent-session-registry'
import type { StructuredAgentTurnHost } from '../runtime/orchestration/turn-delivery/send-agent-turn'
import type { Delivery } from './external-conversation-types'
/** The pane key a chat's status row is published under: its conversation's. */
export { chatPaneKey } from '../../shared/agent-session/view/structured-agent-session-projection'

const REFUSED: Delivery = { outcome: 'refused', reason: 'agent_not_reachable' }

export type ConversationChat = StructuredAgentTurnHost &
  Pick<
    StructuredAgentSessionHost,
    | 'respondToPrompt'
    | 'cancel'
    | 'subscribeTurnCompletions'
    | 'journalReads'
    | 'currentWork'
    | 'publishedWork'
    | 'conversation'
  > & {
    deps: {
      store: {
        getConversation(sessionId: string): { currentFence: number; provider?: string } | null
      }
    }
  }

/** The native-chat host is installed lazily and can be replaced, so readers follow it. */
export type ConversationChatHost = {
  current: () => ConversationChat | null
  /** Installs the host if needed; null when it cannot be. */
  ensure: () => Promise<ConversationChat | null>
  onChanged: (listener: () => void) => () => void
}

export function runtimeChatHost(runtime: {
  ensureStructuredAgentSessionHost: () => Promise<void>
}): ConversationChatHost {
  return {
    current: getStructuredAgentSessionHost,
    ensure: async () => {
      await runtime.ensureStructuredAgentSessionHost().catch(() => undefined)
      return getStructuredAgentSessionHost()
    },
    onChanged: onStructuredAgentSessionHostChanged
  }
}

function callerFor(link: { sessionId: string }): {
  callerKey: string
} {
  return { callerKey: `trusted-local:connector:${link.sessionId}` }
}

function envelope(
  chat: ConversationChat,
  link: { sessionId: string },
  method: string,
  fields: Record<string, unknown>
): AgentSessionMutationEnvelope | null {
  const conversation = chat.deps.store.getConversation(link.sessionId)
  if (!conversation) {
    return null
  }
  return {
    sessionId: link.sessionId,
    clientOperationId: createStructuredAgentSessionOperationId(randomUUID),
    expectedRuntimeFence: conversation.currentFence,
    payloadFingerprint: computeAgentSessionPayloadFingerprint({
      method,
      sessionId: link.sessionId,
      fields
    })
  }
}

/** Neither working nor waiting on a prompt; an uninstalled chat runs nothing. */
export function chatIsIdle(chat: ConversationChat | null, sessionId: string): boolean {
  const work = chat?.publishedWork(sessionId)
  return !work || (!work.working && !work.actionablePrompts.length)
}

/** The chat's own Stop, which also settles a pending prompt; an idle or uninstalled chat has nothing to stop. */
export async function stopChat(
  chat: ConversationChat | null,
  link: { sessionId: string },
  signal?: AbortSignal
): Promise<Delivery> {
  const work = await chat?.currentWork(link.sessionId)
  if (!chat || !work || (!work.working() && !work.hasActionablePrompt())) {
    return { outcome: 'accepted' }
  }
  const mutation = envelope(chat, link, 'agentSession.cancel', {})
  if (!mutation) {
    return REFUSED
  }
  if (signal?.aborted) {
    return REFUSED
  }
  try {
    const result = await chat.cancel(callerFor(link), { envelope: mutation })
    return result.ok ? { outcome: 'accepted' } : REFUSED
  } catch {
    return { outcome: 'unknown', reason: 'writer_failed' }
  }
}
