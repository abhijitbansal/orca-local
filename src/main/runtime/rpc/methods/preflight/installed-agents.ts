import type { z } from 'zod'
import type { TuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent'
import type { OrcaRuntimeService } from '../../../orca-runtime'
import { parseRoutableExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { PreflightAgentDetection } from '../../../../../shared/rpc-contract/preflight/preflight-params'
import { LocalOnlyUnsupportedError } from '../../../../../shared/local-only-unsupported-error'
import {
  assertAgentDetectionHostRunning,
  detectAgentsOnHost,
  type AgentDetectionHost
} from '../../../../preflight/workspace-agent-detection'
import { getPreflightWslTarget } from '../../../../ipc/preflight/preflight-runtime-target'
import { agentCommandOverrideDetectionOptions } from '../../../../preflight/installed-agent-detection'
import { resolveQualifiedAgentDetectionHost } from './preflight-workspace-target'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'
import { isTuiAgent } from '../../../../../shared/agent-launch/catalog/tui-agent-config'
import { installedStructuredChatAgents } from '../../../agent-session/launch/structured-agent-availability'

type InstalledAgentsRuntime = Pick<
  OrcaRuntimeService,
  | 'showManagedWorktree'
  | 'resolveManagedFolderWorkspace'
  | 'requireStore'
  | 'resolveAgentDetectionHost'
>

type AgentHostRead =
  | { method: 'preflight.installedAgents' }
  | { method: 'preflight.agentModels'; agent: string }

export async function readOnWorkspaceAgentHost(
  runtime: InstalledAgentsRuntime,
  params: z.infer<typeof PreflightAgentDetection>,
  read: AgentHostRead,
  onHost: (host: AgentDetectionHost, workspacePath?: string) => Promise<unknown>
) {
  let selectedWorktree:
    | Awaited<ReturnType<InstalledAgentsRuntime['showManagedWorktree']>>
    | undefined
  let selectedFolder:
    | NonNullable<ReturnType<InstalledAgentsRuntime['resolveManagedFolderWorkspace']>>
    | undefined
  if (params.worktreeId) {
    if (parseWorkspaceKey(params.worktreeId)?.type === 'folder') {
      selectedFolder =
        runtime.resolveManagedFolderWorkspace(params.worktreeId, params.worktreeHostId) ?? undefined
      if (!selectedFolder) {
        throw new Error('selector_not_found')
      }
    }
    const worktree = selectedFolder
      ? { id: params.worktreeId, hostId: selectedFolder.hostId }
      : (selectedWorktree = await runtime.showManagedWorktree(
          `id:${params.worktreeId}`,
          params.worktreeHostId
        ))
    const host = parseRoutableExecutionHostId(worktree.hostId)
    if (!host || (params.worktreeHostId && params.worktreeHostId !== worktree.hostId)) {
      throw new Error('worktree_execution_host_unresolved')
    }
    // A saved ssh: or runtime: workspace has no host to ask here; it never falls back to this computer.
    if (host.kind === 'runtime' || host.kind === 'ssh') {
      throw new LocalOnlyUnsupportedError(host.kind, read.method)
    }
  }
  const host = await resolveQualifiedAgentDetectionHost(
    runtime,
    params.worktreeId
      ? { ...params, worktreeHostId: selectedFolder?.hostId ?? selectedWorktree?.hostId }
      : params,
    selectedWorktree,
    selectedFolder
  )
  return onHost(host, selectedWorktree?.path ?? selectedFolder?.workspace.folderPath)
}

export function listInstalledWorkspaceAgents(
  runtime: InstalledAgentsRuntime,
  params: z.infer<typeof PreflightAgentDetection>
) {
  return readOnWorkspaceAgentHost(
    runtime,
    params,
    { method: 'preflight.installedAgents' },
    (host) => readInstalledAgentsOnHost(runtime, host)
  )
}

export async function readInstalledAgentsOnHost(
  runtime: InstalledAgentsRuntime,
  host: AgentDetectionHost,
  onlyTuiAgent?: TuiAgent
) {
  await assertAgentDetectionHostRunning(host)
  const settings = runtime.requireStore().getSettings()
  const overrides = agentCommandOverrideDetectionOptions(settings.agentCmdOverrides)
  const terminalAgents = await detectAgentsOnHost(
    host,
    onlyTuiAgent ? { ...overrides, onlyTuiAgent } : overrides
  )
  const agents = [...terminalAgents]
  const known = new Set(terminalAgents)
  if (
    host.kind === 'local' &&
    !getPreflightWslTarget(host.context) &&
    (!onlyTuiAgent || !known.has(onlyTuiAgent))
  ) {
    const chatAgents = await installedStructuredChatAgents(runtime, {
      onlyAgent: onlyTuiAgent,
      skipAgents: known
    })
    for (const agent of chatAgents) {
      if (isTuiAgent(agent)) {
        agents.push(agent)
      }
    }
  }
  return {
    agents,
    settings: {
      disabledTuiAgents: settings.disabledTuiAgents,
      defaultTuiAgent: settings.defaultTuiAgent
    }
  }
}
