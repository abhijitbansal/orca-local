import { createHash } from 'node:crypto'
import type {
  RuntimeRequestGuard,
  RuntimeRequestPreparation
} from '../../../../shared/remote-runtime/rpc/runtime-rpc-envelope'

// Local-only: names kept for upstream's callers. No transport exists, so no worker server is ever reached.

export type OrchestrationWorkerServer = {
  environmentId: string
  name: string
  peerFingerprint: string
  homePeerFingerprint?: string
  pairingRevision?: number
  sharedHost?: true
}

/** Accepted and ignored: every worker-server call is refused before any of these are read. */
export type OrchestrationEnvironmentCallOptions = {
  prepareRequest?: RuntimeRequestPreparation
  prepareGuard?: RuntimeRequestGuard
  contractVerified?: boolean
  expectedEnvironmentPairingRevision?: number
  observeOnly?: true
  signal?: AbortSignal
  readyOnly?: boolean
}

/** Uninhabited, so nothing can install a transport. */
export type OrchestrationEnvironmentTransport = never

/** Names a peer already written in this computer's orchestration database. */
export function fingerprintOrchestrationPeer(publicKeyB64: string): string {
  return createHash('sha256').update(Buffer.from(publicKeyB64, 'base64')).digest('base64url')
}
