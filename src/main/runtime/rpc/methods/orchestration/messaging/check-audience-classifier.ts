import type { OrcaRuntimeService } from '../../../../orca-runtime'
import type { OrchestrationDb } from '../../../../orchestration/db/orchestration-db'
import type {
  MailSourceMessage,
  StructuredMailProvenanceCache
} from '../../../../orchestration/mailbox/structured-mail/structured-mail-source'

export type CheckMailAudience = 'conversation' | 'orca'

export type AudienceMetaRow = MailSourceMessage & { sequence: number }

// Lightweight metadata columns only: never copy `body` or `subject` while classifying audience.
export const AUDIENCE_META_COLUMNS =
  'id, sequence, from_handle, run_id, type, payload, answer_sender_snapshot, created_at, thread_id'

/** Audience scope for unread mail checks from a chat bound to an external conversation; null when
 *  no audience split applies (unbound chats, terminal agents, or a bot's shared Chat in an Orca turn).
 *  No chat is bound to an external conversation in this build, so none applies. */
export function resolveCheckMailAudience(
  _runtime: OrcaRuntimeService,
  _sessionId: string | undefined
): CheckMailAudience | null {
  return null
}

export function classifyAudienceBatch(args: {
  db: OrchestrationDb
  mailboxHandle: string
  sessionId: string
  senderSnapshot: ReturnType<OrcaRuntimeService['orchestrationSenderNames']['snapshotReader']>
  provenanceCache: StructuredMailProvenanceCache
  messages: readonly MailSourceMessage[]
}): Map<string, boolean> {
  // Without an external conversation, no message is a conversation's report.
  return new Map(args.messages.map((message) => [message.id, false]))
}
