// Local-only stub: agents shared by other Orca accounts arrive over the cloud relay, which this build
// does not have, so the list is always known and always empty.
import type {
  SharedBotHostView,
  SharedBotRequestView
} from '../../../../../shared/bots/shared-bot-hosts'
import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { parseWorkspaceKey } from '../../../../../shared/workspace/identity/workspace-scope'

const NO_HOSTS: readonly SharedBotHostView[] = []
const NO_REQUESTS: readonly SharedBotRequestView[] = []
const NO_ENVIRONMENT_IDS: readonly string[] = []

export type SharedBotHostsChanged = (endedEnvironmentIds: readonly string[]) => void
export type AgentHomeRow = {
  id: string
  connectionId?: string | null
  executionHostId?: string | null
}
export type AgentHomeContext = {
  current?: ExecutionHostId | null
  rows?: readonly AgentHomeRow[]
  botId?: string
}

export function installSharedBotHostCatalog(_onHostsChanged?: SharedBotHostsChanged): () => void {
  return () => {}
}

export function sharedBotHostsHydrated(): boolean {
  return true
}

export function sharedBotHostsAnswered(): Promise<void> {
  return Promise.resolve()
}

export function readSharedBotHosts(): readonly SharedBotHostView[] {
  return NO_HOSTS
}

export function listedSharedBotHostEnvironmentIds(): readonly string[] | null {
  return NO_ENVIRONMENT_IDS
}

export function subscribeSharedBotHosts(_listener: () => void): () => void {
  return () => {}
}

export function sharedBotHostFor(_target: RuntimeClientTarget): SharedBotHostView | null {
  return null
}

export async function isSharedBotHostOnceListed(_environmentId: string): Promise<boolean> {
  return false
}

export function maybeSharedBotHost(_environmentId: string): boolean {
  return false
}

export function sharedBotHostOf(_hostId: ExecutionHostId): SharedBotHostView | null {
  return null
}

export function isSharedBotHost(_hostId: ExecutionHostId): boolean {
  return false
}

export function sharedBotHostIdOf(_botId: string): ExecutionHostId | null {
  return null
}

export function agentHomeHostId(
  _worktreeId: string,
  _context: AgentHomeContext = {}
): ExecutionHostId | null {
  return null
}

/** The host of the row this window holds for a Home, else this computer, as an owner's own Home is. */
export function agentHomeOwnerHostId(
  worktreeId: string,
  context: Omit<AgentHomeContext, 'current'> = {}
): ExecutionHostId {
  const scope = parseWorkspaceKey(worktreeId)
  const row =
    scope?.type === 'folder'
      ? context.rows?.find((candidate) => candidate.id === scope.folderWorkspaceId)
      : undefined
  return row ? getRepoExecutionHostId(row) : LOCAL_EXECUTION_HOST_ID
}

export function readTeamSharingOffered(): boolean {
  return false
}

export function useTeamSharingOffered(): boolean {
  return false
}

export function useSharedBotRequests(_enabled = true): readonly SharedBotRequestView[] {
  return NO_REQUESTS
}

export function useSharedBotHosts(): readonly SharedBotHostView[] {
  return NO_HOSTS
}

export function useSharedBotHostOf(_hostId: ExecutionHostId): SharedBotHostView | null {
  return null
}
