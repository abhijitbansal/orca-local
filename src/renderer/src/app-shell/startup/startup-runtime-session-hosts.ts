import {
  toRuntimeExecutionHostId,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'

async function listPairedRuntimeEnvironmentsForStartup() {
  try {
    return await window.api.runtimeEnvironments.list()
  } catch (err) {
    console.warn('Failed to list runtime session hosts for startup:', err)
    return []
  }
}

export async function listRuntimeSessionHostsForStartup(): Promise<{
  hostIds: ExecutionHostId[]
  sshHostIdByRuntimeHostId: Map<ExecutionHostId, ExecutionHostId>
}> {
  const environments = await listPairedRuntimeEnvironmentsForStartup()
  const hostIds = new Set<ExecutionHostId>(
    environments.map((environment) => toRuntimeExecutionHostId(environment.id))
  )
  // No runtime host is managed over SSH in this build, so nothing maps to an SSH host.
  return { hostIds: [...hostIds], sshHostIdByRuntimeHostId: new Map() }
}
