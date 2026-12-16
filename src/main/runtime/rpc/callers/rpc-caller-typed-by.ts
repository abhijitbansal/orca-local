import type { AgentJournalTypedBy } from '../../../../shared/agent-session/journal/agent-journal-typed-by'
import { isAgentRpcCaller, type RpcCallerIdentity } from './rpc-caller-identity'

/** Where a message was typed, from the transport alone; unknown callers stamp nothing. No account is
 *  known to this build, so a paired device carries only its device id. */
export function typedByOf(context: {
  caller?: RpcCallerIdentity | undefined
}): AgentJournalTypedBy | undefined {
  const { caller } = context
  if (caller?.kind === 'desktop') {
    return { by: 'host' }
  }
  if (caller?.kind === 'local-cli') {
    return { by: 'agent' }
  }
  if (caller?.kind !== 'paired-device') {
    return undefined
  }
  // An agent's CLI over a device's pairing is still that device's: whom it acts for reads it.
  if (isAgentRpcCaller(caller)) {
    return { by: 'agent', deviceId: caller.deviceId }
  }
  return { by: 'device', deviceId: caller.deviceId }
}
