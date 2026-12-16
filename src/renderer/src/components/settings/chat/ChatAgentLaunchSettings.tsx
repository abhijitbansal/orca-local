import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import { useEffect } from 'react'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import { getAgentCatalog } from '@/lib/agent-catalog/agent-catalog'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import {
  chatProviderAgents,
  useHostStructuredAgentsVersion
} from '@/runtime/native-chat/agent-catalogs/chat-provider-agents'
import { recomputeOn } from '@/lib/recompute-on'
import {
  readChatProgram,
  resolveChatProgramContext
} from '@/lib/agent-session/launch/inventory/host-chat-program'
import { useChatProgramFacts } from '@/lib/agent-session/launch/inventory/host-chat-program-acquisition'
import { useAppStore } from '@/store/index'
import { useAppStoreWithHostStatuses } from '@/store/slices/runtime-status/views/use-runtime-status-view'
import { agentLaunchRouteStoreFor } from '@/lib/agent-session/launch/routing/agent-launch-route-input'
import { readNativeDetectedAgents } from '@/store/slices/agent-inventory/local-detected-agent-store-state'
import { AgentOpensAsControl } from '../../agent/launch-settings/AgentChatChoiceControls'
import {
  buildAgentOpensAs,
  type AgentOpensAs
} from '../../../lib/agent-session/launch/native-chat-provider-choice'
import { SettingsGroup, SettingsGroupScrollRows } from '../section-layout/SettingsGroup'
import { getChatLaunchEntriesByKey } from './chat-launch-search'
import { useTranslate } from '@/i18n/use-translate'

const WORKSPACE = { kind: 'floating' } as const

export function ChatAgentLaunchSettings({
  settings,
  updateSettings
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => void | Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const hostAgentsVersion = useHostStructuredAgentsVersion()
  useChatProgramFacts(WORKSPACE)
  useEffect(() => {
    void useAppStore.getState().ensureNativeDetectedAgents()
  }, [])
  const detected = useAppStore(readNativeDetectedAgents)
  const chatOnlyKey = useAppStoreWithHostStatuses((appState, statuses) => {
    const state = agentLaunchRouteStoreFor(appState, statuses)
    const context = resolveChatProgramContext(state, WORKSPACE)
    return chatProviderAgents(LOCAL_EXECUTION_HOST_ID, undefined)
      .filter(
        (agent) =>
          !detected?.includes(agent) &&
          readChatProgram(statuses, agent, context, detected) === 'available'
      )
      .join(' ')
  })
  const chatOnly = new Set(chatOnlyKey.split(' '))
  const entry = getChatLaunchEntriesByKey(t).agents
  const rows = getAgentCatalog().flatMap((agent) => {
    const opensAs = recomputeOn([hostAgentsVersion], () =>
      buildAgentOpensAs({
        agent: agent.id,
        cliDetected: detected === null ? null : detected.includes(agent.id),
        chatProgramHere: chatOnly.has(agent.id),
        settings,
        updateSettings
      })
    )
    if (!opensAs) {
      return []
    }
    return <ChatAgentRow key={agent.id} agent={agent.id} label={agent.label} opensAs={opensAs} />
  })
  return (
    <SettingsGroup title={entry.title} description={entry.description}>
      {/* Why: one row per agent; past five the card scrolls. */}
      <SettingsGroupScrollRows rowCount={rows.length} label={entry.title}>
        {rows}
      </SettingsGroupScrollRows>
    </SettingsGroup>
  )
}

type ChatAgentRowProps = { agent: TuiAgent; label: string; opensAs: AgentOpensAs }

function ChatAgentRow({ agent, label, opensAs }: ChatAgentRowProps): React.JSX.Element {
  return (
    <div data-settings-row="" className="flex items-center justify-between gap-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <AgentIcon agent={agent} size={16} />
        <div className="min-w-0">
          <div className="text-sm font-medium">{label}</div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <AgentOpensAsControl label={label} opensAs={opensAs} />
      </div>
    </div>
  )
}
