import { SHARE_BY_BOT, SHARE_SCOPED } from '../../../../shared/bots/bot-share-rpc-methods'
import {
  BotChatAdoptContinuedHome,
  BotChatSearch,
  BotChatsOwn,
  BotChatTreeRead
} from '../../../../shared/rpc-contract/bots-params'
import {
  readSharedBotChatTreeParts,
  runtimeBotChatTreeHost,
  type BotChatTreeParts
} from '../../../bots/bot-chat-tree-host'
import { readBotOwnWork } from '../../../bots/bot-own-chat-panes'
import { runtimeBotChatSearchHost, searchBotChats } from '../../../bots/bot-chat-search-host'
import { runtimeBotChats } from '../../../bots/bot-chat-session'
import { defineMethod, notShared } from '../core'
import { botChatsOfPerson, withBotChatPeople } from '../../../bots/team-share/bot-share-chats'
import {
  botChatTreeForViewer,
  hostChatId,
  type BotChatTreeViewer
} from '../../../bots/bot-chat-tree-viewer'
import type { BotChatHostWork } from '../../../bots/team-share/bot-share-chats'

/** Each Home's person and every Dispatch under each chat, by host chat id, as the host tree has them. */
function hostWorkOf(parts: BotChatTreeParts): BotChatHostWork {
  const dispatches = new Map<string, string[]>()
  for (const { chatId, dispatch } of parts.placed) {
    dispatches.set(chatId, [...(dispatches.get(chatId) ?? []), dispatch.id])
  }
  return {
    homes: new Map(
      parts.tree.chats.flatMap((chat) =>
        chat.whoseHome ? [[chat.chatId, chat.whoseHome] as const] : []
      )
    ),
    dispatches
  }
}

/** Who reads an agent's chats: only the owner reaches this build. */
function chatTreeViewerOf(): Omit<BotChatTreeViewer, 'bot'> {
  return { person: 'owner' }
}

export const BOT_CHAT_TREE_METHODS = [
  defineMethod({
    name: 'bots.chatTree',
    permission: 'workspace',
    share: SHARE_BY_BOT,
    params: BotChatTreeRead,
    handler: async (params, context) => {
      const { runtime } = context
      runtime.bots.assertEnabled()
      const bot = runtime.bots.list().find((entry) => entry.id === params.botId)
      const viewer = { ...chatTreeViewerOf(), bot: bot ?? {} }
      const read =
        params.chatId === undefined
          ? params
          : { ...params, chatId: hostChatId(params.chatId, viewer.person) }
      const parts = await readSharedBotChatTreeParts(runtime, read)
      const view = botChatTreeForViewer(parts.tree, viewer, { page: params.chatId !== undefined })
      return withBotChatPeople(runtime, bot, view, viewer.person, hostWorkOf(parts))
    }
  }),
  // Each bot's own side chats, pane and title, so its row's line says what any of them is doing.
  // A host that can't tell refuses rather than answer none: a client treats none as none of the
  // person's, and would keep a chat of theirs from going unread.
  defineMethod({
    name: 'bots.chats.own',
    permission: 'workspace',
    share: SHARE_SCOPED,
    params: BotChatsOwn,
    handler: async (params, context) => {
      context.runtime.bots.assertEnabled()
      const host = runtimeBotChatTreeHost(context.runtime)
      return readBotOwnWork(host, params.botIds, { reader: 'owner', sources: context.runtime })
    }
  }),
  defineMethod({
    name: 'bots.chats.search',
    permission: 'workspace',
    share: SHARE_BY_BOT,
    params: BotChatSearch,
    handler: async (params, context) => {
      context.runtime.bots.assertEnabled()
      const viewer = chatTreeViewerOf()
      const bot = context.runtime.bots.list().find((entry) => entry.id === params.botId)
      const host = runtimeBotChatSearchHost(context.runtime)
      // The same tree read the search makes (`recentBotChatTreeParts` keeps it), for its Homes.
      const work = await host
        .treeParts(params.botId)
        .then(hostWorkOf)
        .catch(() => undefined)
      return withBotChatPeople(
        context.runtime,
        bot,
        await searchBotChats(
          host,
          params,
          viewer,
          botChatsOfPerson(context.runtime, bot, viewer.person, params.person, work)
        ),
        viewer.person,
        work
      )
    }
  }),
  defineMethod({
    name: 'bots.chats.adoptContinuedHome',
    ...notShared('workspace'),
    params: BotChatAdoptContinuedHome,
    handler: async (params, context) => {
      context.runtime.bots.assertEnabled()
      const adopted = await runtimeBotChats(context.runtime).adoptContinuedHome(
        params.botId,
        'owner',
        params.replacedSessionId,
        params.nextSessionId
      )
      return { adopted }
    }
  })
]
