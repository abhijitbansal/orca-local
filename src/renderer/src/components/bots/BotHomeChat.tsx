import { useEffect } from 'react'
import { toast } from 'sonner'
import { openBotChat } from '@/lib/bot-catalog'
import { useWorkspaceAgent } from './bot-workspace'
import { botErrorMessage } from './bot-presentation'
import { readAgentSessionErrorRefusal } from '../../../../shared/agent-session/failures/agent-session-write-failure'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useAgentHomeDetection } from '@/lib/agent-session/launch/inventory/useAgentHomeDetection'
import { useAgentDetectionTargetForWorktree } from '@/lib/agent-session/launch/inventory/useAgentDetectionTarget'
import { isBotHomeTab, isHostedBotChatTab } from '../../../../shared/bots/bot-home-tab'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import { useBotHostDown } from '@/lib/bot-host-views'
import { hostlessChatsAreLocal } from '@/lib/workspace/ownership/recorded-workspace-owner'
import {
  isWorkspaceOwnedByThisWindow,
  useWindowOwnershipSnapshot
} from '@/lib/workspace/ownership/window-ownership-client'
import { isPersonWorkspaceKey } from '../../../../shared/workspace/identity/person-workspace-key'

/** An agent's page always has its Home tab; the runtime keeps the
 *  Chat or makes a new one, e.g. after an agent change. Viewing another person's workspace never opens a Home. */
export function BotHomeChat({ workspaceId }: { workspaceId: string }): null {
  const resolved = useWorkspaceAgent(workspaceId)
  const bot = resolved?.isOwnWorkspace ? resolved.agent : null
  const botId = bot?.id ?? null
  const hostId = bot?.hostId ?? null
  const agent = bot?.agent ?? null
  // This computer's agent; another host's Home tab arrives from that host.
  const local = bot !== null && bot.hostId === LOCAL_EXECUTION_HOST_ID
  // Why: the Home's + menu then lists its agents on first open.
  const detectionTarget = useAgentDetectionTargetForWorktree(workspaceId)
  useAgentHomeDetection(workspaceId, bot ? detectionTarget : undefined)
  const sessionId = local ? (bot?.chatSessionId ?? null) : null
  const ready = useAppStoreKey(
    'workspaceSessionReady',
    (workspaceSessionReady) => !local || workspaceSessionReady
  )
  const shown = useAppStore((state) => {
    if (!local) {
      return false
    }
    const hostlessAreLocal = hostlessChatsAreLocal(state, workspaceId)
    return (state.unifiedTabsByWorktree[workspaceId] ?? []).some(
      (tab) =>
        isHostedBotChatTab(tab, bot, hostlessAreLocal) &&
        isBotHomeTab(tab, bot) &&
        tab.agentSessionAgent === agent
    )
  })
  // Asked again once an away or connecting host is live.
  const down = useBotHostDown(hostId ?? LOCAL_EXECUTION_HOST_ID) !== null
  const ownershipSnapshot = useWindowOwnershipSnapshot()
  // Only the window that owns the bot's home ensures its Home tab (a tab window holds only side chats).
  const ownsHome =
    hostId !== null && isWorkspaceOwnedByThisWindow(workspaceId, hostId, ownershipSnapshot)
  useEffect(() => {
    if (
      !botId ||
      !hostId ||
      !ownsHome ||
      !ready ||
      shown ||
      down ||
      isPersonWorkspaceKey(workspaceId)
    ) {
      return
    }
    openBotChat({ hostId, id: botId }).catch((error: unknown) => {
      console.error('Failed to open the bot chat:', error)
      // A refused Home says why once per bot; a dropped call still retries quietly on the next change.
      if (readAgentSessionErrorRefusal(error)) {
        toast.error(botErrorMessage(error), { id: `bot-home-refused:${botId}` })
      }
    })
  }, [botId, hostId, ownsHome, agent, sessionId, ready, shown, down, workspaceId])
  return null
}
