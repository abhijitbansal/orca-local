import { mainProcessState as state } from '../main-process-state'
import type { ServeOptions } from './serve-options'

export async function printServeReady(options: ServeOptions): Promise<void> {
  const runtime = state.core.runtime
  if (!runtime) {
    throw new Error('Runtime must be initialized before printing serve readiness')
  }
  await state.core.serveReadinessPublisher.publish(
    {
      runtimeId: runtime.getRuntimeId(),
      boundEndpoint: null,
      advertisedEndpoint: null,
      // WSL barrier fails open; pending warns clients PTY launch may still race repair.
      managedWslCliReconciliation: state.managedWslCliReconciliationStatus,
      pairing: {
        available: false,
        reason: 'disabled_by_operator',
        guidance: 'This build has no network listener; connect with the orca CLI on this machine.'
      }
    },
    { mode: options.json ? 'json' : 'human' }
  )
}
