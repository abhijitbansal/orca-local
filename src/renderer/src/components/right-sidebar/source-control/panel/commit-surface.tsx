import { useStore } from 'zustand'
import { CommitArea } from '../commit/commit-area'
import { localizedDivergedTwinsNextStep } from '../review/source-control-primary-action'
import type { SourceControlPanelReadyProps } from './panel-props'

type SourceControlCommitSurfaceProps = SourceControlPanelReadyProps & {
  showGenericEmptyState: boolean
}

export function SourceControlCommitSurface({
  activeRepo,
  model,
  showGenericEmptyState
}: SourceControlCommitSurfaceProps) {
  const {
    activeConnectionId,
    activeGroupId,
    activeSourceControlLaunchPlatform,
    activeWorktreeId,
    commitError,
    commitFailureRecoveryPrompt,
    divergedTwinsNextStep,
    dropdownItems,
    generateError,
    getLaunchActionRecipe,
    grouped,
    handleActionInvoke,
    handleCancelGenerate,
    handleFixCommitFailureWithAI,
    handleFixPushFailureWithAI,
    handleGenerateCommitMessageClick,
    handlePrimaryClick,
    hasPartiallyStagedChanges,
    inFlightRemoteOpKind,
    isAbortingOperation,
    isCommitting,
    isGenerating,
    isLaunchingCommitFailureAgent,
    isLaunchingPushFailureAgent,
    isRemoteOperationActive,
    openSourceControlAiSettings,
    primaryAction,
    pushRecovery,
    remoteActionError,
    remoteStatus,
    resolvedCommitMessageAi,
    saveLaunchActionDefault,
    sourceControlAiActionsVisible,
    unresolvedConflicts,
    updateCommitDraft,
    operationView
  } = model
  const commitMessage = useStore(operationView, (s) => s.draft)
  const upstreamName = remoteStatus?.upstreamName
  const divergedTwinsNotice = divergedTwinsNextStep
    ? localizedDivergedTwinsNextStep(divergedTwinsNextStep, upstreamName)
    : null
  // Sync's review stop is the only Sync error shown verbatim (others are rewritten), and the
  // warning line already names its next step; matching on text would break on a language switch.
  const hideTwinsSyncStop =
    divergedTwinsNotice !== null &&
    remoteActionError?.kind === 'sync' &&
    remoteActionError.message === remoteActionError.rawError

  return (
    <CommitArea
      worktreeId={activeWorktreeId}
      connectionId={activeConnectionId}
      repoId={activeRepo.id}
      launchPlatform={activeSourceControlLaunchPlatform}
      commitMessage={commitMessage}
      commitError={commitError}
      commitFailureRecoveryPrompt={commitFailureRecoveryPrompt}
      pushRecovery={pushRecovery}
      remoteActionError={
        pushRecovery || hideTwinsSyncStop ? null : (remoteActionError?.message ?? null)
      }
      divergedTwinsNotice={divergedTwinsNotice}
      isCommitting={isCommitting}
      isFixingCommitFailureWithAI={isLaunchingCommitFailureAgent}
      isFixingPushFailureWithAI={isLaunchingPushFailureAgent}
      groupId={activeGroupId ?? activeWorktreeId}
      showComposer={!showGenericEmptyState}
      sourceControlAiActionsVisible={sourceControlAiActionsVisible}
      aiAgentConfigured={resolvedCommitMessageAi?.ok === true}
      isGenerating={isGenerating}
      generateError={generateError}
      stagedCount={grouped.staged.length}
      hasPartiallyStagedChanges={hasPartiallyStagedChanges}
      hasUnresolvedConflicts={unresolvedConflicts.length > 0}
      isRemoteOperationActive={isRemoteOperationActive || isAbortingOperation}
      inFlightRemoteOpKind={inFlightRemoteOpKind}
      primaryAction={primaryAction}
      dropdownItems={dropdownItems}
      fixCommitFailureRecipe={getLaunchActionRecipe('fixCommitFailure')}
      fixPushFailureRecipe={getLaunchActionRecipe('fixPushFailure')}
      onCommitMessageChange={(value) => {
        if (!activeWorktreeId) {
          return
        }
        updateCommitDraft(value)
      }}
      onGenerate={handleGenerateCommitMessageClick}
      onCancelGenerate={handleCancelGenerate}
      onSaveLaunchActionDefault={saveLaunchActionDefault}
      onOpenSourceControlAiSettings={openSourceControlAiSettings}
      onFixCommitFailureWithAI={handleFixCommitFailureWithAI}
      onFixPushFailureWithAI={handleFixPushFailureWithAI}
      onPrimaryAction={handlePrimaryClick}
      onDropdownAction={handleActionInvoke}
    />
  )
}
