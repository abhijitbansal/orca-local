import type { OrcaRuntimeService } from '../../../../orca-runtime'
import { defineOrchestrationMethod } from '../access/orchestration-method-access'
import type { WorkerTerminalReleaseRuntime } from '../../../../orchestration/terminal-authority/release/worker-terminal-release-runtime'
import type { FederatedDispatchRow } from '../../../../orchestration/db/orchestration-records'
import {
  keepPaneOpen,
  paneAutoCloseState
} from '../../../../orchestration/db/worker-terminal/worker-bound-terminals'
import { resolvePinnedFederatedServer } from '../../../../orchestration/legacy-remote-home/pinned-federated-server'
import { resolveStructuredWorkerIdentityForSession } from '../../../../orchestration/terminal-authority/structured-sessions/structured-worker-authority'
import {
  OrchestrationWorkerKeepOpenParams,
  OrchestrationWorkerSubjectParams
} from '../../../../../../shared/rpc-contract/orchestration/orchestration-worker-release-params'

export const ORCHESTRATION_WORKER_KEEP_OPEN_METHODS = [
  defineOrchestrationMethod({
    name: 'orchestration.workerAutoClose',
    access: {
      kind: 'reads',
      targets: { paneKey: 'worker', sessionId: 'worker', terminal: 'worker' }
    },
    permission: 'workspace',
    share: 'not-shared',
    params: OrchestrationWorkerSubjectParams,
    handler: (params, { runtime }) => {
      const paneKey = resolveWorkerPaneKey(runtime, params)
      return {
        autoClose: paneKey
          ? paneAutoCloseState(runtime.getOrchestrationDb(), runtime, paneKey)
          : null
      }
    }
  }),
  defineOrchestrationMethod({
    name: 'orchestration.workerKeepOpen',
    access: {
      kind: 'writes',
      targets: { paneKey: 'worker', sessionId: 'worker', terminal: 'worker' }
    },
    permission: 'workspace',
    share: 'not-shared',
    params: OrchestrationWorkerKeepOpenParams,
    handler: (params, { runtime }) => {
      const paneKey = resolveWorkerPaneKey(runtime, params)
      if (!paneKey) {
        return { autoClose: null }
      }
      const db = runtime.getOrchestrationDb()
      if (params.keep) {
        keepPaneOpen(db, paneKey)
      } else {
        db.allowWorkerTerminalAutoClose(paneKey, (resource) =>
          runtime.isWorkerAgentInTurn(resource) ? null : Date.now()
        )
      }
      return { autoClose: paneAutoCloseState(db, runtime, paneKey) }
    }
  }),
  defineOrchestrationMethod({
    name: 'orchestration.workerTerminalUserInput',
    access: {
      kind: 'writes',
      targets: { paneKey: 'worker', sessionId: 'worker', terminal: 'worker' }
    },
    permission: 'workspace',
    share: 'not-shared',
    params: OrchestrationWorkerSubjectParams,
    // Older clients still report typing; only Keep open keeps a worker now, so this records nothing.
    handler: () => ({ changed: 0 })
  }),
  defineOrchestrationMethod({
    name: 'orchestration.workerChatTouch',
    access: {
      kind: 'writes',
      targets: { paneKey: 'worker', sessionId: 'worker', terminal: 'worker' }
    },
    permission: 'workspace',
    share: 'not-shared',
    params: OrchestrationWorkerSubjectParams,
    // Older clients still report viewing; answered like typing, without `pending`, so they stop retrying.
    handler: () => ({ changed: 0 })
  })
]

// Structured workers are named by session; their pane key is a credential the owning runtime resolves.
function resolveWorkerPaneKey(
  runtime: OrcaRuntimeService,
  params: { paneKey?: string; sessionId?: string; terminal?: string }
): string | null | undefined {
  if (params.sessionId) {
    // Durable identity, not live authority: a closing chat's tab must still be keepable.
    return resolveStructuredWorkerIdentityForSession(params.sessionId, runtime.getOrchestrationDb())
      ?.paneKey
  }
  return params.paneKey ?? (params.terminal ? runtime.getTerminalPaneKey(params.terminal) : null)
}

/** A Dispatch saved as running on another server cannot be asked whether the user kept it open: its
 *  server is out of reach in this build, so resolving it refuses and nothing is stopped. */
export async function refuseFederatedStopWhileKeptOpen(
  runtime: WorkerTerminalReleaseRuntime,
  federated: FederatedDispatchRow
): Promise<void> {
  await resolvePinnedFederatedServer(runtime, federated)
}
