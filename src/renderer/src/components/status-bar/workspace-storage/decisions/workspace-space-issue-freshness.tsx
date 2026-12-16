import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'

/** No issue provider is read in this build, so a linked issue has nothing to re-read. */
export function refreshLinkedIssueForWorktree(
  _worktreeId: string,
  _executionHostId?: ExecutionHostId
): void {}
