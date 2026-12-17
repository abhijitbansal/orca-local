import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { Bot } from '../../../../shared/bot-types'
import {
  botNeedsYouCount,
  botNowForReader,
  botWaitingChats,
  type BotNeed,
  type BotNow
} from '../../../../shared/bots/bot-now'
import { useListedBotItemsNeedingOwner } from '@/lib/bot-catalog'
import { usePublishBotNeedsYou } from './bot-needs-you-published'
import { useBotActivity } from './use-bot-activity'
import { useBotChatTree } from './use-bot-chat-tree'
import { chatPaneKey } from '../../../../shared/agent-session/view/structured-agent-session-projection'
import { useBotOthersWorkScope } from '@/lib/bot-own-work'
import {
  isWorkspaceOwnedByThisWindow,
  useWindowOwnershipSnapshot
} from '@/lib/workspace/ownership/window-ownership-client'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import { folderWorkspaceKey } from '../../../../shared/workspace/identity/workspace-scope'
import { useBotSessionFeedState } from './bot-feed-home-status'

/** The needs this build raises: connector sign-ins, access requests and paired-server asks have no source here. */
export type BotNeedView = Exclude<BotNeed, { kind: 'connector' | 'access' | 'paired-ask' }>
export type BotNowView = Omit<BotNow, 'needs' | 'ownNeeds'> & {
  needs: BotNeedView[]
  ownNeeds: BotNeedView[]
}

const isRaisedNeed = (need: BotNeed): need is BotNeedView =>
  need.kind !== 'connector' && need.kind !== 'access' && need.kind !== 'paired-ask'

/** What needs the owner and what is working, for the panel header, Activity tab and list, and panel toggle. */
export function useBotNow(bot: Bot | null): BotNowView {
  // Other people's chats, workers and runs stay listed, uncounted (`botNowForReader`).
  const others = useBotOthersWorkScope(bot)
  const agentHostId = bot?.hostId ?? LOCAL_EXECUTION_HOST_ID
  const activity = useBotActivity(bot)
  const storeChatState = useAppStoreKey('agentStatusByPaneKey', (agentStatusByPaneKey) =>
    bot?.chatSessionId
      ? (agentStatusByPaneKey.get(chatPaneKey(bot.chatSessionId))?.state ?? null)
      : null
  )
  const ownershipSnapshot = useWindowOwnershipSnapshot()
  const ownedHere =
    bot === null ||
    isWorkspaceOwnedByThisWindow(
      folderWorkspaceKey(bot.folderWorkspaceId),
      bot.hostId,
      ownershipSnapshot
    )
  const feedChatState = useBotSessionFeedState(
    bot,
    bot?.chatSessionId ?? null,
    !ownedHere && storeChatState === null
  )
  const chatState = storeChatState ?? feedChatState
  const { chats } = useBotChatTree(bot)
  const waitingChats = useMemo(() => botWaitingChats(chats), [chats])
  return useMemo(() => {
    const now = botNowForReader({ activity, chatState, waitingChats }, others, agentHostId)
    return {
      ...now,
      needs: now.needs.filter(isRaisedNeed),
      ownNeeds: now.ownNeeds.filter(isRaisedNeed)
    }
  }, [activity, chatState, waitingChats, others, agentHostId])
}

/** The bot's Needs you count, unfiltered (`botNeedsYouCount`): the Items tab badge, the panel toggle,
 *  the header's dot and its line's count all read this. */
export function useBotNeedsYouCount(bot: Bot | null, now: Pick<BotNowView, 'needsYou'>): number {
  // The host's own count, sent with each items change: no surface reads the item list for it.
  const count = botNeedsYouCount(now.needsYou, useListedBotItemsNeedingOwner(bot) ?? 0)
  // The sidebar row and Cmd+J say this number too, without reads of their own.
  usePublishBotNeedsYou(bot, count)
  return count
}
