import type { ComposerModel } from '../composer-model'

type ComposerNavigationActionsInput = Pick<
  ComposerModel,
  | 'closeModal'
  | 'creating'
  | 'folderPathStatusBlocksCreate'
  | 'folderTargetRequiresConnection'
  | 'openSettingsPage'
  | 'openSettingsTarget'
  | 'selectedProjectGroup'
  | 'setActiveRuntimeEnvironmentPreference'
  | 'smartNameJiraSourceContext'
  | 'sourceIntentBlocksCreate'
>

import { useCallback } from 'react'
import { taskSourceRelayedWslHost } from '../../../../../shared/work-items/task-source-relayed-wsl-host'

export function useComposerNavigationActions(input: ComposerNavigationActionsInput) {
  const {
    closeModal,
    creating,
    folderPathStatusBlocksCreate,
    folderTargetRequiresConnection,
    openSettingsPage,
    openSettingsTarget,
    selectedProjectGroup,
    sourceIntentBlocksCreate
  } = input

  const handleOpenAgentSettings = useCallback((): void => {
    openSettingsTarget({ pane: 'agents', repoId: null })
    openSettingsPage()
    closeModal()
  }, [closeModal, openSettingsPage, openSettingsTarget])

  // Local-only: Jira is removed, so there are no integration settings to open.
  const handleOpenJiraSettings = useCallback((): void => {}, [])

  const folderCreateDisabled =
    creating ||
    sourceIntentBlocksCreate ||
    !selectedProjectGroup?.parentPath ||
    folderPathStatusBlocksCreate ||
    folderTargetRequiresConnection

  // Why: a relayed WSL host's Jira connection lives on that host, which Settings here cannot show,
  // and switching servers to it fails. No link; the status says where to connect instead.
  const jiraSourceIsRelayedWslHost = taskSourceRelayedWslHost(smartNameJiraSourceContext) !== null

  return {
    handleOpenAgentSettings,
    handleOpenJiraSettings: jiraSourceIsRelayedWslHost ? undefined : handleOpenJiraSettings,
    folderCreateDisabled
  }
}
