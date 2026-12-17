import { useCallback, useEffect, useRef, useState } from 'react'
import type { AgentSessionAccountUsage } from '../../../../../shared/agent-session/lifecycle/accounts/agent-session-account-usage'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'

/** The `/usage` modal's read of its chat's account; closing the modal retires every read. */
export function useNativeChatAccountUsage(sessionId: string, target: RuntimeClientTarget) {
  const [shown, setShown] = useState<{
    /** The newest read; late replies to older ones are dropped. */
    request: number
    result: AgentSessionAccountUsage | null
  }>({ request: 0, result: null })
  const nextRequest = useRef(0)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const read = useCallback(
    () =>
      callStructuredAgentSession<AgentSessionAccountUsage>(target, 'agentSession.accountUsage', {
        sessionId
      }),
    [sessionId, target]
  )
  const load = useCallback(
    async (request: number) => {
      const result = await read().catch(() => ({ status: 'failed' as const }))
      setShown((current) => (current.request === request ? { ...current, result } : current))
    },
    [read]
  )
  const refresh = useCallback(() => {
    if (!mounted.current) {
      return
    }
    const request = ++nextRequest.current
    setShown({ request, result: null })
    void load(request)
  }, [load])
  // The modal opens loading; its first read settles into that state unless a later read took
  // over. A replayed mount (dev StrictMode) drops the read its cleanup retired.
  useEffect(() => {
    let live = true
    void read()
      .catch(() => ({ status: 'failed' as const }))
      .then((result) => {
        if (live) {
          setShown((current) => (current.request === 0 ? { ...current, result } : current))
        }
      })
    return () => {
      live = false
    }
  }, [read])
  return { result: shown.result, refresh }
}
