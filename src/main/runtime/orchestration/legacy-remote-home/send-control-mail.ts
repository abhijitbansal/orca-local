import type { OrchestrationDb } from '../db/orchestration-db'
import type { OrcaRuntimeService } from '../../orca-runtime'
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'
import { ORCHESTRATION_FEDERATION_CONTROL_MAIL_PROTOCOL_VERSION } from '../../../../shared/orchestration/orchestration-runtime-capabilities'
import type { SendParams } from '../../rpc/methods/orchestration/messaging/send-params'
import type { SendRecipientWarning } from '../../rpc/methods/orchestration/messaging/recipient-routing'
import type { z } from 'zod'

type SendParamsInput = z.infer<typeof SendParams>
type SendReceipt = <T extends object>(receipt: T) => T & { warnings?: SendRecipientWarning[] }

/** Control mail to a federated worker: the relay it needs is removed, so a legacy Dispatch refuses it
 *  before anything is queued, and any other recipient is left to the local path (undefined). */
export function sendFederatedControlMail(args: {
  params: SendParamsInput
  runtime: OrcaRuntimeService
  db: OrchestrationDb
  from: string
  to: string
  messageRunId: string | undefined
  revalidateLegacyCoordinator: (() => string) | undefined
  recordMutationReceipt: ((receipt: unknown) => void) | undefined
  withSendWarnings: SendReceipt
}): unknown {
  const { db, to } = args
  const dispatchId = to.startsWith('dispatch:') ? to.slice('dispatch:'.length) : undefined
  if (!dispatchId || to !== `dispatch:${dispatchId}` || !db.getFederatedDispatch(dispatchId)) {
    return undefined
  }
  throw new LocalOnlyUnsupportedError('runtime', 'orchestration.send')
}

export function federatedControlMailRefusal(
  dispatchId: string,
  protocolVersion: number,
  workerState: () => string | undefined
): { code: 'capability_unsupported' | 'dispatch_inactive'; message: string } | undefined {
  if (protocolVersion < ORCHESTRATION_FEDERATION_CONTROL_MAIL_PROTOCOL_VERSION) {
    return {
      code: 'capability_unsupported',
      message: `Federated Dispatch ${dispatchId} does not support coordinator control mail; start a fresh worker after updating its Orca server.`
    }
  }
  if (workerState() !== 'ready') {
    return { code: 'dispatch_inactive', message: `Federated Dispatch ${dispatchId} is not active.` }
  }
  return undefined
}
