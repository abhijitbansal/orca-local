import type {
  FederationRelayDirection,
  FederationRelayItemRow,
  WorkerReportOutcome
} from '../db/orchestration-records'
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'
import type { OrchestrationDb } from '../db/orchestration-db'

/** The relay to a paired computer is removed (I4); queuing for it fails before anything is stored. */
export function enqueueFederationRelay(
  this: OrchestrationDb,
  _params: {
    dispatchId: string
    direction: FederationRelayDirection
    kind: string
    payload: string
    messageId?: string
    settleRemoteOutcome?: WorkerReportOutcome
    answerSenderReport?: unknown
    remoteQuestion?: true
  }
): FederationRelayItemRow {
  throw new LocalOnlyUnsupportedError('runtime', 'orchestration.federationRelay')
}

export type FederationRelayEnqueueMethods = {
  enqueueFederationRelay: typeof enqueueFederationRelay
}

export function attachFederationRelayEnqueue(ctor: { prototype: object }): void {
  Object.assign(ctor.prototype, {
    enqueueFederationRelay
  })
}
