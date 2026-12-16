import { useMemo } from 'react'
import type { GitBranchCompareSummary } from '../../../../../../shared/git/diff/git-diff-compare-types'
import { isStageableStatusEntry } from '../../../../../../shared/source-control/listing/source-control-discard-all-sequence'
import { resolveDropdownItems } from '../panel/source-control-dropdown-items'
import type { SourceControlRebaseModel } from '../panel/base-rebase-state'
import { resolveCommitAreaPrimaryAction } from '../review/source-control-primary-action'
import type { SourceControlEntryGroups } from '../../../../../../shared/source-control/listing/source-control-section-order'

type PrimaryInput = Parameters<typeof resolveCommitAreaPrimaryAction>[0]
type DropdownInput = Parameters<typeof resolveDropdownItems>[0]

export function useSourceControlActionModel({
  grouped,
  hasCommitMessage,
  unresolvedConflictCount,
  isCommitting,
  isRemoteOperationActive,
  isAbortingOperation,
  remoteStatus,
  inFlightRemoteOpKind,
  isRemoteOperationInAnotherWorktree,
  branchSummary,
  branchName,
  conflictOperation,
  effectiveBaseRef,
  rebaseMenu,
  suppressPullAfterRebase,
  divergedTwinsNextStep
}: {
  grouped: SourceControlEntryGroups
  hasCommitMessage: boolean
  unresolvedConflictCount: number
  isCommitting: boolean
  isRemoteOperationActive: boolean
  isAbortingOperation: boolean
  remoteStatus: PrimaryInput['upstreamStatus']
  inFlightRemoteOpKind: PrimaryInput['inFlightRemoteOpKind']
  isRemoteOperationInAnotherWorktree: boolean
  branchSummary: GitBranchCompareSummary | null
  branchName: string
  conflictOperation: DropdownInput['conflictOperation']
  effectiveBaseRef: string | null
  rebaseMenu: Pick<
    SourceControlRebaseModel,
    'rebaseBehindCount' | 'rebaseBlockedByDirtyTree' | 'rebaseContinueState'
  >
  suppressPullAfterRebase: boolean
  divergedTwinsNextStep: PrimaryInput['divergedTwinsNextStep']
}) {
  const hasUnstagedChanges = grouped.unstaged.length > 0 || grouped.untracked.length > 0
  const hasStageableChanges = useMemo(
    () =>
      grouped.unstaged.some(isStageableStatusEntry) ||
      grouped.untracked.some(isStageableStatusEntry),
    [grouped.unstaged, grouped.untracked]
  )
  const hasPartiallyStagedChanges = useMemo(() => {
    if (grouped.staged.length === 0 || grouped.unstaged.length === 0) {
      return false
    }
    const unstagedPaths = new Set(grouped.unstaged.map((entry) => entry.path))
    return grouped.staged.some((entry) => unstagedPaths.has(entry.path))
  }, [grouped.staged, grouped.unstaged])

  const primaryAction = useMemo(
    () =>
      resolveCommitAreaPrimaryAction({
        stagedCount: grouped.staged.length,
        hasUnstagedChanges,
        hasStageableChanges,
        hasPartiallyStagedChanges,
        hasMessage: hasCommitMessage,
        hasUnresolvedConflicts: unresolvedConflictCount > 0,
        isCommitting,
        isRemoteOperationActive: isRemoteOperationActive || isAbortingOperation,
        upstreamStatus: remoteStatus,
        inFlightRemoteOpKind,
        isRemoteOperationInAnotherWorktree,
        branchCommitsAhead:
          branchSummary?.status === 'ready' ? (branchSummary.commitsAhead ?? 0) : undefined,
        hasCurrentBranch: Boolean(branchName),
        suppressPullAfterRebase,
        divergedTwinsNextStep
      }),
    [
      suppressPullAfterRebase,
      divergedTwinsNextStep,
      hasCommitMessage,
      grouped.staged.length,
      hasStageableChanges,
      hasUnstagedChanges,
      hasPartiallyStagedChanges,
      isCommitting,
      isAbortingOperation,
      isRemoteOperationActive,
      inFlightRemoteOpKind,
      isRemoteOperationInAnotherWorktree,
      branchSummary?.commitsAhead,
      branchSummary?.status,
      branchName,
      remoteStatus,
      unresolvedConflictCount
    ]
  )

  const { rebaseBehindCount, rebaseBlockedByDirtyTree, rebaseContinueState } = rebaseMenu
  const dropdownItems = useMemo(
    () =>
      resolveDropdownItems({
        stagedCount: grouped.staged.length,
        hasUnstagedChanges,
        hasStageableChanges,
        hasPartiallyStagedChanges,
        hasMessage: hasCommitMessage,
        hasUnresolvedConflicts: unresolvedConflictCount > 0,
        isCommitting,
        isRemoteOperationActive: isRemoteOperationActive || isAbortingOperation,
        conflictOperation,
        upstreamStatus: remoteStatus,
        inFlightRemoteOpKind,
        branchCommitsAhead:
          branchSummary?.status === 'ready' ? (branchSummary.commitsAhead ?? 0) : undefined,
        hasCurrentBranch: Boolean(branchName),
        rebaseBaseRef: effectiveBaseRef,
        rebaseBehindCount,
        rebaseBlockedByDirtyTree,
        rebaseContinueReady: rebaseContinueState === 'ready',
        suppressPullAfterRebase,
        divergedTwinsNextStep,
        primaryActionKind: primaryAction.disabled ? undefined : primaryAction.kind,
        primaryRequiresForceWithLease: primaryAction.requiresForceWithLease === true
      }),
    [
      divergedTwinsNextStep,
      primaryAction,
      rebaseBehindCount,
      rebaseContinueState,
      rebaseBlockedByDirtyTree,
      suppressPullAfterRebase,
      hasCommitMessage,
      grouped.staged.length,
      hasStageableChanges,
      hasUnstagedChanges,
      hasPartiallyStagedChanges,
      isCommitting,
      conflictOperation,
      isAbortingOperation,
      isRemoteOperationActive,
      inFlightRemoteOpKind,
      branchSummary?.commitsAhead,
      branchSummary?.status,
      branchName,
      effectiveBaseRef,
      remoteStatus,
      unresolvedConflictCount
    ]
  )
  return {
    hasPartiallyStagedChanges,
    primaryAction,
    dropdownItems
  }
}

export type SourceControlActionModel = ReturnType<typeof useSourceControlActionModel>
