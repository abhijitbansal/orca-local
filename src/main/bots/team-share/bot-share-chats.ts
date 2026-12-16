// Local-only stub: agents are never shared with other people in this build, so every chat is the
// owner's and no chat needs a teammate's stamp.
import type { Bot } from '../../../shared/bot-types'
import { actsForOwner } from '../../../shared/bots/bot-acts-for'
import type { BotChatTreeChat } from '../../../shared/bots/bot-chat-tree'
import type { BotHomeOf } from '../../../shared/bots/bot-home-of'
import type { RpcContext } from '../../runtime/rpc/core'
import type {
  BotShareCallerScope,
  RpcCallerScope
} from '../../runtime/rpc/callers/rpc-caller-scope'
import type { OrcaRuntimeService } from '../../runtime/orca-runtime'
import {
  readBotConversationActsFor,
  type BotConversationActsForSources
} from '../bot-conversation-acts-for'
import type { TabPerson } from './teammate-rules'

export type ChatAuthor = 'owner' | { accountId: string; botId?: string }
export type BotChatHostWork = {
  homes: ReadonlyMap<string, BotHomeOf>
  dispatches: ReadonlyMap<string, readonly string[]>
}

// Still reports a claimed share, so handlers that refuse one keep refusing it.
export function botShareScopeOf(
  context: Pick<RpcContext, 'callerScope'>
): BotShareCallerScope | null {
  return context.callerScope?.kind === 'bot-share' ? context.callerScope : null
}

export function actingTeammateOf(
  context: Pick<RpcContext, 'callerScope'>
): BotShareCallerScope | null {
  return botShareScopeOf(context)
}

export function chatAuthorOf(_scope: RpcCallerScope | undefined): ChatAuthor | undefined {
  return undefined
}

export function stampHomeChatActsFor(
  _runtime: Pick<OrcaRuntimeService, 'bots' | 'getOrchestrationDb'>,
  _workspaceId: string,
  _sessionId: string,
  _person: TabPerson,
  _author?: ChatAuthor
): void {}

export function stampWorkerChatActsFor(
  _runtime: Pick<OrcaRuntimeService, 'bots' | 'getOrchestrationDb'>,
  _workspaceId: string,
  _sessionId: string,
  _starter: string
): void {}

export function emptyChatReusableBy(
  sources: BotConversationActsForSources,
  scope: BotShareCallerScope | null
): (chatId: string) => boolean {
  return (chatId) => {
    const recorded = readBotConversationActsFor(sources, chatId)
    return scope === null && (!recorded || actsForOwner(recorded.actsFor))
  }
}

export function withBotChatPeople<T extends { chats: BotChatTreeChat[] }>(
  _sources: BotConversationActsForSources,
  _bot: Pick<Bot, 'shares'> | undefined,
  read: T,
  _viewer: BotHomeOf = 'owner',
  _work?: BotChatHostWork
): T {
  return read
}

export function botChatsOfPerson(
  _sources: BotConversationActsForSources,
  _bot: Pick<Bot, 'shares'> | undefined,
  _viewer: BotHomeOf,
  _person: string | null | undefined,
  _work?: BotChatHostWork
): (chats: BotChatTreeChat[]) => BotChatTreeChat[] {
  return (chats) => chats
}
