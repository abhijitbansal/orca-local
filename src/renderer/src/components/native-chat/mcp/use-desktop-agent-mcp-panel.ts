import { useCallback, useEffect, useRef, useState } from 'react'
import { isPairedWebClientWindow } from '@/app-shell/chrome/desktop-window-chrome'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  AgentSessionMcpOperation,
  AgentSessionMcpResult
} from '../../../../../shared/agent-session/options/protocol/agent-session-mcp'
import { createAgentSessionMcpPanelHook } from '../../../../../shared/agent-session/view/use-agent-session-mcp-panel'

const useAgentSessionMcpPanel = createAgentSessionMcpPanelHook({
  useCallback,
  useEffect,
  useRef,
  useState
})

/**
 * `/mcp` panel hook for Desktop. Sign-in pages open in the user's browser; a callback is never
 * relayed here, so a host that is not this computer keeps the manual paste path (`runtime: 'remote'`).
 */
export function useDesktopAgentSessionMcpPanel({
  host,
  call,
  refreshKey,
  reconnectFeedback,
  openBrowser
}: {
  host: RuntimeClientTarget
  call: (operation: AgentSessionMcpOperation) => Promise<AgentSessionMcpResult>
  refreshKey: string
  reconnectFeedback: boolean
  openBrowser: (url: string) => void
}) {
  const remoteHost = host.kind !== 'local' || isPairedWebClientWindow()
  const openSignInUrl = useCallback((url: string): void => openBrowser(url), [openBrowser])
  const panel = useAgentSessionMcpPanel(call, openSignInUrl, refreshKey, { reconnectFeedback })
  const runtime: 'local' | 'remote' = remoteHost ? 'remote' : 'local'
  return { ...panel, runtime }
}
