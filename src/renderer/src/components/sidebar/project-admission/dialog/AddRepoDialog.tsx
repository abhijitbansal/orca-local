import React, { useState } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useCreateRepo } from '../create/useCreateRepo'
import { AddRepoDialogStepContent } from './AddRepoDialogStepContent'
import { useAddRepoCloneFlow } from './useAddRepoCloneFlow'
import { useAddRepoLocalFolderFlow } from './useAddRepoLocalFolderFlow'
import { useAddRepoServerPathFlow } from './useAddRepoServerPathFlow'
import { showWslHostWindowsDriveRefusal } from '@/lib/workspace/creation/wsl-host-windows-drive-refusal-toast'
import { useAddRepoHostSelection } from '../host-selection/use-add-repo-host-selection'
import { useCompleteGitRepoAdd } from '../completion/use-complete-git-repo-add'
import { useCreateProjectDefaults } from '../create/useCreateProjectDefaults'
import { useAddRepoHostScopedReset } from '../host-selection/use-add-repo-host-scoped-reset'
import { AddRepoDialogChrome } from './AddRepoDialogChrome'
import { useAddRepoNestedReviewController } from '../nested-import/useAddRepoNestedReviewController'
import {
  useAddRepoHostedController,
  type AddRepoDialogProps
} from '../host-selection/use-add-repo-hosted-controller'
import { routeAddRepoBrowse } from './add-repo-browse-authority'
import { useAddRepoDialogModalPaths } from './use-add-repo-dialog-modal-paths'
import { useAddRepoEntryStepState, useApplyEntryRequest } from './use-add-repo-entry-request-state'
import { appStoreActions } from '@/store/actions'

export default React.memo(function AddRepoDialog({ hosted }: AddRepoDialogProps) {
  const isOpen = useAppStoreKey('activeModal', (activeModal) =>
    hosted ? hosted.open : activeModal === 'add-repo'
  )
  const modalPaths = useAddRepoDialogModalPaths(Boolean(hosted), hosted?.entryRequest)
  const addRepoPath = appStoreActions.addRepoPath
  const addNonGitFolder = appStoreActions.addNonGitFolder
  const openModal = appStoreActions.openModal
  const scanNestedRepos = appStoreActions.scanNestedRepos
  const cancelNestedRepoScan = appStoreActions.cancelNestedRepoScan
  const importNestedRepos = appStoreActions.importNestedRepos
  const repos = useAppStoreKey('repos')
  const fetchWorktrees = appStoreActions.fetchWorktrees
  const settings = useAppStoreKey('settings')
  const { closeModal, closeForFolderHandoff, finishProjectAdd } = useAddRepoHostedController(hosted)
  const [step, setStep] = useAddRepoEntryStepState(isOpen, modalPaths.entryRequest)
  const [isAdding, setIsAdding] = useState(false)
  const [addProjectBusyLabel, setAddProjectBusyLabel] = useState<string | null>(null)
  const completeGitRepoAdd = useCompleteGitRepoAdd({
    closeModal,
    finishProjectAdd
  })
  const hostSelection = useAddRepoHostSelection()
  const selectedRuntimeEnvironmentId =
    hostSelection.selectedParsedHost?.kind === 'runtime'
      ? hostSelection.selectedParsedHost.environmentId
      : null
  const {
    nestedScan,
    nestedConnectionId,
    nestedSelectedPaths,
    nestedGroupName,
    nestedScanInProgress,
    nestedScanId,
    setNestedSelectedPaths,
    setNestedGroupName,
    setNestedScanInProgress,
    getNestedRepoRuntimeKind,
    showNestedRepoReview,
    setActiveNestedScanId,
    handleStopNestedScan,
    resetNestedRepoReviewState,
    handleImportNestedRepos,
    handleOpenNestedRootFolder,
    resetNestedImportFlow,
    trackNestedBackAction
  } = useAddRepoNestedReviewController({
    reviewRuntimeEnvironmentId: selectedRuntimeEnvironmentId,
    cancelNestedRepoScan,
    closeModal: closeForFolderHandoff,
    fetchWorktrees,
    importNestedRepos,
    onGitRepoReady: completeGitRepoAdd,
    setIsAdding,
    activeRuntimeEnvironmentId: selectedRuntimeEnvironmentId,
    setStep
  })
  const {
    createName,
    createParent,
    createError,
    isCreating,
    setCreateName,
    setCreateParent,
    setCreateError,
    resetCreateState,
    handlePickParent,
    handleCreate
  } = useCreateRepo(
    fetchWorktrees,
    closeForFolderHandoff,
    (repoId, executionHostId) => completeGitRepoAdd(repoId, 'create_project', executionHostId),
    {
      hostId: hostSelection.selectedHostId,
      runtimeEnvironmentId: selectedRuntimeEnvironmentId,
      onWindowsDriveRefusal: showWslHostWindowsDriveRefusal
    }
  )

  const {
    createDefaultParent,
    createGitAvailability,
    createRuntimeParentStatus,
    createParentDefaultPending,
    resetCreateDefaultState,
    markCreateParentTouched
  } = useCreateProjectDefaults({
    step,
    activeRuntimeEnvironmentId: selectedRuntimeEnvironmentId,
    createParent,
    setCreateParent
  })

  const {
    cloneUrl,
    cloneDestination,
    cloneError,
    cloneFolder,
    cloneProgress,
    isCloning,
    changeCloneUrl,
    changeCloneDestination,
    changeCloneFolderName,
    setCloneError,
    resetCloneFlow,
    handlePickDestination,
    handleClone
  } = useAddRepoCloneFlow({
    step,
    hostId: hostSelection.selectedHostId,
    activeRuntimeEnvironmentId: selectedRuntimeEnvironmentId,
    workspaceDir: settings?.workspaceDir,
    fetchWorktrees,
    onGitRepoReady: completeGitRepoAdd
  })

  const { handleBrowse, resetLocalFolderFlow } = useAddRepoLocalFolderFlow({
    isOpen,
    droppedLocalPath: modalPaths.droppedLocalPath,
    pickedLocalPaths: modalPaths.pickedLocalPaths,
    onPickedPathsUnsettled: closeModal,
    activeRuntimeEnvironmentId: selectedRuntimeEnvironmentId,
    addRepoPath,
    openModal,
    closeModal: closeForFolderHandoff,
    fetchWorktrees,
    scanNestedRepos,
    setActiveNestedScanId,
    setNestedScanInProgress,
    showNestedRepoReview,
    onGitRepoReady: completeGitRepoAdd,
    setIsAdding,
    setAddProjectBusyLabel
  })
  const {
    serverPath,
    isAddingServerPath,
    setServerPath,
    resetServerPathFlow,
    handleAddServerPath
  } = useAddRepoServerPathFlow({
    addRepoPath,
    addNonGitFolder,
    activeRuntimeEnvironmentId: selectedRuntimeEnvironmentId,
    closeModal: closeForFolderHandoff,
    fetchWorktrees,
    getNestedRepoRuntimeKind,
    scanNestedRepos,
    setActiveNestedScanId,
    setNestedScanInProgress,
    showNestedRepoReview,
    onGitRepoReady: completeGitRepoAdd,
    setAddProjectBusyLabel,
    onWindowsDriveRefusal: showWslHostWindowsDriveRefusal
  })

  const resetState = useAddRepoHostScopedReset({
    isOpen,
    hostSelection,
    setStep,
    setIsAdding,
    setAddProjectBusyLabel,
    resetLocalFolderFlow,
    resetServerPathFlow,
    resetCloneFlow,
    resetCreateDefaultState,
    resetCreateState,
    resetNestedImportFlow,
    resetNestedRepoReviewState
  })

  useApplyEntryRequest({
    isOpen,
    entryRequest: modalPaths.entryRequest,
    selectedHostId: hostSelection.selectedHostId,
    showRefusal: showWslHostWindowsDriveRefusal,
    setCloneUrl: changeCloneUrl
  })
  // Clone and create need a host; each clears its own stale error first.
  const openHostStep = (next: 'clone' | 'create', clearError: (error: null) => void) => () => {
    if (hostSelection.selectedHostId) {
      clearError(null)
      setStep(next)
    }
  }

  const handleBack = (): void => {
    if (step === 'nested') {
      trackNestedBackAction()
    }
    resetState()
  }

  const handleOpenChange = (open: boolean): void => {
    if (!open) {
      if (step === 'nested' && !isAdding) {
        trackNestedBackAction()
      }
      closeModal()
      resetState()
    }
  }

  const directEntry = modalPaths.entryRequest !== null
  const suppressStartStep = modalPaths.entryRequest?.kind === 'picked-local-paths'
  const chromeOpen = isOpen && (!suppressStartStep || step !== 'add')

  return (
    <AddRepoDialogChrome
      isOpen={chromeOpen}
      step={step}
      hideBack={directEntry}
      isAdding={isAdding}
      isCloning={isCloning}
      onBack={handleBack}
      onCloseAutoFocus={hosted?.onCloseAutoFocus}
      onOpenChange={handleOpenChange}
    >
      <AddRepoDialogStepContent
        step={step}
        isRuntimeEnvironmentActive={Boolean(selectedRuntimeEnvironmentId)}
        activeRuntimeEnvironmentId={selectedRuntimeEnvironmentId}
        repoCount={repos.length}
        isAdding={isAdding}
        addProjectBusyLabel={addProjectBusyLabel}
        nestedScanInProgress={nestedScanInProgress}
        nestedScanId={nestedScanId}
        serverPath={serverPath}
        directEntry={directEntry}
        isAddingServerPath={isAddingServerPath}
        cloneUrl={cloneUrl}
        cloneDestination={cloneDestination}
        cloneError={cloneError}
        cloneFolder={cloneFolder}
        cloneProgress={cloneProgress}
        isCloning={isCloning}
        selectedHostLabel={hostSelection.selectedHostLabel}
        nestedScan={nestedScan}
        nestedIsSsh={Boolean(nestedConnectionId)}
        nestedSelectedPaths={nestedSelectedPaths}
        nestedGroupName={nestedGroupName}
        createName={createName}
        createParent={createParent}
        createError={createError}
        isCreating={isCreating}
        actionsDisabled={!hostSelection.selectedHostId}
        browseHostKind={hostSelection.selectedParsedHost?.kind === 'local' ? 'local' : 'runtime'}
        createDefaultParent={createDefaultParent}
        createGitAvailability={createGitAvailability}
        createRuntimeParentStatus={createRuntimeParentStatus}
        createParentDefaultPending={createParentDefaultPending}
        manualCreateParentEntry={Boolean(selectedRuntimeEnvironmentId)}
        onBrowse={() =>
          routeAddRepoBrowse(hostSelection.selectedParsedHost, {
            browseLocal: () => void handleBrowse(),
            browseRuntime: () => setStep('server-path')
          })
        }
        onOpenCloneStep={openHostStep('clone', setCloneError)}
        onOpenCreateStep={openHostStep('create', setCreateError)}
        onStopNestedScan={handleStopNestedScan}
        onServerPathChange={setServerPath}
        onAddServerPath={(kind) => void handleAddServerPath(kind)}
        onCloneUrlChange={changeCloneUrl}
        onCloneDestinationChange={changeCloneDestination}
        onCloneFolderNameChange={changeCloneFolderName}
        onPickCloneDestination={handlePickDestination}
        onClone={handleClone}
        onNestedGroupNameChange={setNestedGroupName}
        onNestedSelectedPathsChange={setNestedSelectedPaths}
        onImportNestedRepos={(mode) => void handleImportNestedRepos(mode)}
        onOpenNestedRootFolder={() => void handleOpenNestedRootFolder()}
        onCreateNameChange={(value) => {
          setCreateName(value)
          setCreateError(null)
        }}
        onCreateParentChange={(value) => {
          markCreateParentTouched(value)
          setCreateParent(value)
          setCreateError(null)
        }}
        onPickCreateParent={() => {
          void handlePickParent().then((dir) => {
            if (dir) {
              markCreateParentTouched(dir)
            }
          })
        }}
        onCreate={handleCreate}
      />
    </AddRepoDialogChrome>
  )
})
