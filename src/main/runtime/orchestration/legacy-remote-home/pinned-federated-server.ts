// Local-only stub: a Dispatch saved as running on another Orca server can never be reached from here.
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'
import type { FederatedDispatchRow } from '../db/orchestration-records'
import type { WorkerTerminalReleaseRuntime } from '../terminal-authority/release/worker-terminal-release-runtime'

export async function resolvePinnedFederatedServer(
  _runtime: Pick<WorkerTerminalReleaseRuntime, 'resolveOrchestrationWorkerServer'>,
  _federated: FederatedDispatchRow
): Promise<Awaited<ReturnType<WorkerTerminalReleaseRuntime['resolveOrchestrationWorkerServer']>>> {
  throw new LocalOnlyUnsupportedError('runtime', 'resolvePinnedFederatedServer')
}
