// Local-only: only the record shapes kept bot code still reads; nothing is delivered from a connector.
import type { ConnectorAsker } from '../../shared/connectors/connector-cloud-contract'
import type { ConnectorSource } from '../../shared/connectors/external-conversation-link'

export type ConversationKey = { source: ConnectorSource; externalId: string }

export type ConversationOpener = {
  key: ConversationKey
  asker?: ConnectorAsker
  memorySource?: string
}

export type Delivery =
  | { outcome: 'accepted'; inTurn?: true; muted?: true }
  | { outcome: 'refused'; reason: 'agent_not_reachable' }
  | { outcome: 'unknown'; reason: 'writer_failed' | 'replayed_after_restart' }
