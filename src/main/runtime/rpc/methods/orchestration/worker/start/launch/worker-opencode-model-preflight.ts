import { resolveWorkerConfiguredAgentParams } from './worker-configured-agent-preflight'
import { formatDroppedInheritedLaunchWarning } from './worker-launch-preferences'
import { prepareLocalWorkerStart } from './worker-start-validation'
import {
  refuseUnmatchedWorkerSelector,
  type WorkerStartSelectorLabel
} from '../worker-start-selector-refusal'
import type { WorkerStartInput } from '../worker-start-input'
import type { OrcaRuntimeService } from '../../../../../../orca-runtime'
import { OrchestrationError } from '../../../../../../orchestration/orchestration-error'
import { OPENCODE_RESUME_PREFERENCES_REFUSAL } from '../../../../../../../../shared/agent-session/lifecycle/operations/agent-session-host-authority'

export async function probeWorkerOpenCodeModelLaunchSupport(
  runtime: OrcaRuntimeService,
  params: { agent?: string; model?: string },
  target: { worktree?: string }
): Promise<boolean> {
  return Boolean(
    params.model &&
    params.agent &&
    runtime.resolveOrchestrationAgentLauncher(params.agent) === 'opencode' &&
    (await runtime.probeOrchestrationOpenCodeModelLaunchSupport({ ...target, model: params.model }))
  )
}

export async function resolveLocalWorkerStartLaunch(args: {
  params: WorkerStartInput
  createsWorktree: boolean
  existingWorktree: string
  reopensTerminal?: true
  targetLabel: WorkerStartSelectorLabel
  runtime: OrcaRuntimeService
  resolveTarget: () => Promise<{ repo?: string; worktree?: string }>
}) {
  const { createsWorktree, existingWorktree, targetLabel, runtime, resolveTarget } = args
  const launchParams = await refuseUnmatchedWorkerSelector(targetLabel, () =>
    resolveWorkerConfiguredAgentParams(runtime, args.params, resolveTarget)
  )
  let openCodeModelLaunchSupported = false
  let probeDropWarning: string | undefined
  if (
    args.reopensTerminal &&
    launchParams.agent === 'opencode' &&
    (launchParams.model || launchParams.effort)
  ) {
    // A follow-up's model and effort are always inherited, so they drop rather than refuse.
    probeDropWarning = formatDroppedInheritedLaunchWarning(
      launchParams,
      OPENCODE_RESUME_PREFERENCES_REFUSAL
    )
  } else if (!createsWorktree && launchParams.agent === 'opencode' && launchParams.model) {
    try {
      openCodeModelLaunchSupported = await refuseUnmatchedWorkerSelector(targetLabel, () =>
        probeWorkerOpenCodeModelLaunchSupport(runtime, launchParams, { worktree: existingWorktree })
      )
    } catch (error) {
      if (
        launchParams.inheritedLaunchPreferences &&
        error instanceof OrchestrationError &&
        error.code === 'capability_unsupported'
      ) {
        probeDropWarning = formatDroppedInheritedLaunchWarning(launchParams, error.message)
      } else {
        throw error
      }
    }
  }
  const prepared = await prepareLocalWorkerStart({
    params: probeDropWarning
      ? { ...launchParams, model: undefined, effort: undefined, inheritedLaunchPreferences: false }
      : launchParams,
    createsWorktree,
    runtime,
    openCodeModelLaunchSupported
  })
  const warning = probeDropWarning ?? prepared.launch.warning
  return { ...prepared, ...(warning ? { warning } : {}) }
}
