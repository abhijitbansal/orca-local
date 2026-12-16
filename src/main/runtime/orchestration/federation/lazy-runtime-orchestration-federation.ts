import type { RuntimeOrchestrationEnvelope } from '../../../../shared/remote-runtime/rpc/runtime-rpc-envelope'
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'
import type {
  OrchestrationEnvironmentCallOptions,
  OrchestrationWorkerServer
} from './environment-transport'

/** Local-only: this computer runs every worker. There is no server to list, and asking for one is refused. */
export class LazyRuntimeOrchestrationFederation {
  resetForDatabaseChange(): void {}

  async resolveWorkerServer(_selector: string): Promise<OrchestrationWorkerServer> {
    throw new LocalOnlyUnsupportedError('runtime', 'resolveOrchestrationWorkerServer')
  }

  async listWorkerServers(): Promise<readonly { environmentId: string; name: string }[]> {
    return []
  }

  async callWorkerServer(
    _selector: string,
    method: string,
    _params: unknown,
    _timeoutMs?: number,
    _envelope?: RuntimeOrchestrationEnvelope,
    _internal?: OrchestrationEnvironmentCallOptions
  ): Promise<unknown> {
    throw new LocalOnlyUnsupportedError('runtime', method)
  }

  async sync(_runId?: string): Promise<void> {}

  async syncDispatch(_dispatchId: string): Promise<void> {}

  async syncDispatchAfterCurrent(_dispatchId: string): Promise<void> {}

  ensureRelay(_runId?: string, _options?: { keepAwake?: boolean }): void {}

  stopRelay(): void {}
}
