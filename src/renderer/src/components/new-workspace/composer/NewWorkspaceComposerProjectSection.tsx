import React, { useMemo } from 'react'
import { FolderPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import ProjectCombobox from '@/components/new-workspace/project-selection/ProjectCombobox'
import { ProjectOptionMark } from '../project-selection/ProjectComboboxRow'
import { COMBOBOX_FIELD_SHELL } from '../type-ahead/type-ahead-combobox-styles'
import { openManageProjectsSettings } from '../type-ahead/manage-settings-navigation'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { getSelectedNewWorkspaceProjectOptionId } from '@/lib/workspace/creation/new-workspace-project-options'
import type { NewWorkspaceComposerCardProps } from './new-workspace-composer-card-props'
import { EMPTY_PROJECT_OPTIONS } from './new-workspace-composer-card-props'

type NewWorkspaceComposerProjectSectionProps = Pick<
  NewWorkspaceComposerCardProps,
  | 'projectOptions'
  | 'selectedProjectId'
  | 'onProjectChange'
  | 'projectError'
  | 'showAddProjectButton'
  | 'projectLocked'
  | 'projectLabel'
  | 'projectPlaceholder'
  | 'emptyProjectMessage'
  | 'selectedProjectHostSetupId'
  | 'selectedRepoExecutionHostId'
  | 'onManageProjects'
> & {
  disabled?: boolean
  projectDescriptionId: string
  onAddProject: () => void
  focusNameInput: () => void
  selectedProjectName: string
}

export function NewWorkspaceComposerProjectSection({
  disabled = false,
  projectOptions = EMPTY_PROJECT_OPTIONS,
  selectedProjectId = null,
  onProjectChange,
  projectError,
  showAddProjectButton = true,
  projectLocked = false,
  projectLabel,
  projectPlaceholder,
  emptyProjectMessage,
  projectDescriptionId,
  onAddProject,
  focusNameInput,
  selectedProjectHostSetupId,
  selectedRepoExecutionHostId,
  selectedProjectName,
  onManageProjects = openManageProjectsSettings
}: NewWorkspaceComposerProjectSectionProps): React.JSX.Element {
  const t = useTranslate()
  const addProjectLabel = t('auto.components.NewWorkspaceComposerCard.d6b0a96f32', 'Add project')
  const selectedProjectOptionId = getSelectedNewWorkspaceProjectOptionId(
    projectOptions,
    selectedProjectId,
    selectedProjectHostSetupId,
    selectedRepoExecutionHostId
  )
  const selectedProjectOption = useMemo(
    () => projectOptions.find((option) => option.id === selectedProjectOptionId) ?? null,
    [projectOptions, selectedProjectOptionId]
  )
  return (
    <fieldset disabled={disabled} className="space-y-1">
      <div className="min-w-0 space-y-1">
        <div className="flex h-5 items-center justify-between gap-2">
          <label className="text-xs font-medium text-muted-foreground">
            {projectLabel ?? t('auto.components.NewWorkspaceComposerCard.969a8bff66', 'Project')}
          </label>
          {showAddProjectButton && !projectLocked ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={onAddProject}
                  className="size-5 shrink-0 rounded-sm text-muted-foreground hover:text-foreground"
                  aria-label={addProjectLabel}
                >
                  <FolderPlus className="size-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={6}>
                {addProjectLabel}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>
        <div className="space-y-1" data-contextual-tour-target="workspace-creation-project">
          {projectLocked ? (
            <div
              data-project-combobox-locked="true"
              aria-disabled="true"
              aria-describedby={projectDescriptionId}
              className={cn(
                COMBOBOX_FIELD_SHELL,
                'h-9 w-full cursor-default border-input bg-muted/40 text-sm text-foreground/90 opacity-90'
              )}
            >
              {selectedProjectOption ? <ProjectOptionMark option={selectedProjectOption} /> : null}
              <span className="min-w-0 flex-1 truncate">
                {selectedProjectOption?.displayName ??
                  selectedProjectName ??
                  projectPlaceholder ??
                  t('auto.components.NewWorkspaceComposerCard.dccd26d4e4', 'Choose project')}
              </span>
            </div>
          ) : (
            <ProjectCombobox
              options={projectOptions}
              value={selectedProjectOptionId}
              onValueChange={onProjectChange}
              onValueSelected={focusNameInput}
              onAddProject={onAddProject}
              onManageProjects={() => {
                onManageProjects(
                  selectedProjectOption?.kind === 'project'
                    ? (selectedProjectOption.repo?.id ?? null)
                    : null
                )
              }}
              placeholder={
                projectPlaceholder ??
                t('auto.components.NewWorkspaceComposerCard.dccd26d4e4', 'Choose project')
              }
              triggerClassName="h-9 w-full border-input text-sm focus:border-ring focus:ring-[3px] focus:ring-ring/50"
              invalid={Boolean(projectError)}
              describedBy={projectDescriptionId}
            />
          )}
          {projectError ? (
            <p id={projectDescriptionId} className="wrap-anywhere text-[11px] text-destructive">
              {projectError}
            </p>
          ) : projectOptions.length === 0 ? (
            <p id={projectDescriptionId} className="text-[11px] text-muted-foreground">
              {emptyProjectMessage ??
                t(
                  'auto.components.NewWorkspaceComposerCard.addProjectBeforeWorkspace',
                  'Add a project before creating a workspace.'
                )}
            </p>
          ) : null}
        </div>
      </div>
    </fieldset>
  )
}
