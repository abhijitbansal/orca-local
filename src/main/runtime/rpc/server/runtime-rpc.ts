// Why: the single security boundary for the bundled CLI — auth-token enforcement, metadata publication, transport orchestration.
import { RuntimeRpcLifecycle } from './runtime-rpc-lifecycle'
import type { OrcaRuntimeRpcServerOptions } from './runtime-rpc-pairing-types'

export class OrcaRuntimeRpcServer extends RuntimeRpcLifecycle {
  constructor(options: OrcaRuntimeRpcServerOptions) {
    super(options)
  }

  /** Why: test-only seam — runs one ownership check instead of waiting out the poll interval. */
  checkRuntimeMetadataOwnership(): Promise<void> {
    return this.metadataOwnershipWatch?.check() ?? Promise.resolve()
  }

  async stop(): Promise<void> {
    const transports = this.activeTransports
    this.activeTransports = []
    this.transports = []
    this.metadataOwnershipWatch?.stop()
    this.metadataOwnershipWatch = null
    this.detachPairedServerRows?.()
    this.detachPairedServerRows = null
    const stopResults = await Promise.allSettled(
      transports.map(async (transport) => transport.stop())
    )
    const failedStop = stopResults.find((result) => result.status === 'rejected')
    if (failedStop?.status === 'rejected') {
      throw failedStop.reason
    }
    // Shared userData may describe another live runtime; do not erase its metadata.
  }
}
