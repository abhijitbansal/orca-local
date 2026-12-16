import { parseRoutableExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import type { PtyTransport } from '../../pty-transport/pty-transport-types'

export function isRemotePredictiveEchoHost(params: {
  executionHostId?: string | null
  connectionId?: string | null
  runtimeEnvironmentId?: string | null
}): boolean {
  if (params.connectionId) {
    return true
  }
  const parsed = parseRoutableExecutionHostId(params.executionHostId)
  if (parsed?.kind === 'ssh') {
    return true
  }
  if (params.runtimeEnvironmentId) {
    return true
  }
  return parsed !== null && parsed.kind !== 'local'
}

/** Intercept direct non-query transport writes (shortcuts, paste, drop, quick commands) outside `forwardPtyInput`. */
export function wrapRemoteDrivingWrites(
  transport: PtyTransport,
  isForwarded: () => boolean,
  onDirectDrivingWrite: () => void
): PtyTransport {
  const sendInput: PtyTransport['sendInput'] = (data, inputKind) => {
    if (inputKind !== 'query-reply' && !isForwarded()) {
      onDirectDrivingWrite()
    }
    return transport.sendInput(data, inputKind)
  }
  const sendInputAccepted = transport.sendInputAccepted
  return {
    ...transport,
    sendInput,
    ...(sendInputAccepted
      ? {
          sendInputAccepted: (data, inputKind, options) => {
            if (inputKind !== 'query-reply' && !isForwarded()) {
              onDirectDrivingWrite()
            }
            return sendInputAccepted.call(transport, data, inputKind, options)
          }
        }
      : {})
  }
}
