// Local-only: this computer's label, or the user's rename. A leftover `ssh:` or `runtime:` id keeps
// its own label, so it never reads as this computer.
import {
  isUnresolvedOwnerHostId,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { getHostSettingOverride } from '../../../../../shared/execution-host/host-setting-overrides'
import type { SharedBotHostView } from '../../../../../shared/bots/shared-bot-hosts'
import { getTranslatedExecutionHostLabel } from '@/runtime/hosts/display/execution-host-label'
import type { Translate } from '@/i18n/use-translate'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import type { AppState } from '@/store/types'

/** Prefer the user rename, then the host's own label. */
export function selectExecutionHostDisplayLabel(
  state: AppState,
  hostId: ExecutionHostId,
  options: {
    sshEnvironmentId?: string | null
    t?: Translate
    sharedHost?: SharedBotHostView | null
  } = {}
): string {
  return (
    getHostSettingOverride(state.settings, hostId, 'displayLabel') ||
    getTranslatedExecutionHostLabel(hostId, options.t)
  )
}

/** Return null for contested ownership; unresolved-owner is routing bookkeeping, never a user-visible machine name. */
export function selectWorktreeHostDisplayLabel(state: AppState, worktreeId: string): string | null {
  const hostId = getExecutionHostIdForWorktree(state, worktreeId)
  return isUnresolvedOwnerHostId(hostId) ? null : selectExecutionHostDisplayLabel(state, hostId)
}
