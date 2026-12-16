// Local-only stub: chats are never linked to Slack or any other outside service in this build. Links
// saved by an official build stay on disk unread.
import type { AgentMessageSource } from '../../shared/agent-session/journal/agent-session-message-source'
import type {
  ChatMailPlace,
  ExternalConversationLink
} from '../../shared/connectors/external-conversation-link'
import type { AgentPaneWorkspace } from '../agent-hooks/observations/agent-transition-detector'
import type { WorkspaceRecordStore } from '../runtime/workspaces/metadata/workspace-activity-records'
import type { ConversationKey } from './external-conversation-types'

type LinkRecord = { externalConversations?: unknown }

export type LinkedConversation = { workspace: AgentPaneWorkspace; link: ExternalConversationLink }
export type ExternalConversationLinkStore = WorkspaceRecordStore<
  LinkRecord,
  { externalConversations: ExternalConversationLink[] }
>

const NO_LINKS: readonly LinkedConversation[] = []

export function allLinks(_store: unknown): Iterable<LinkedConversation> {
  return NO_LINKS
}

export function findLink(_store: unknown, _key: ConversationKey): LinkedConversation | null {
  return null
}

export function findLinkForPane(_store: unknown, _paneKey: string): LinkedConversation | null {
  return null
}

export function findLinksForSession(
  _store: unknown,
  _sessionId: string
): readonly LinkedConversation[] {
  return NO_LINKS
}

export function findLinkForSession(_store: unknown, _sessionId: string): LinkedConversation | null {
  return null
}

export function sessionRepliesInSlack(_store: unknown, _sessionId: string): boolean {
  return false
}

export function chatMailPlace(
  _store: unknown,
  _sessionId: string,
  _from: AgentMessageSource
): ChatMailPlace | null {
  return null
}
