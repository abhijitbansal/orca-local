/**
 * Whether a host row stands for a moved project. This build has no WSL hosts, so no row ever does:
 * the moved-project list is always empty and these answers stay constant.
 */
import type { WslMovedProject } from '../../../../shared/wsl-move/wsl-moved-project'
import type { PublicKnownRuntimeEnvironment } from '../../../../shared/remote-runtime/host-catalog/runtime-environments'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import type { ProjectGroup } from '../../../../shared/project/groups/project-group-types'

export type WslMovedHostRowCatalog = {
  repos: readonly Repo[]
  folderWorkspaces: readonly FolderWorkspace[]
  projectGroups: readonly ProjectGroup[]
  runtimeEnvironments: readonly PublicKnownRuntimeEnvironment[]
}

export function wslMovedProjectHasIndexedHostRow(
  _catalog: WslMovedHostRowCatalog,
  _project: WslMovedProject
): boolean {
  return false
}

export function wslMovedProjectOnHost(
  _project: WslMovedProject | null,
  _environments: readonly PublicKnownRuntimeEnvironment[],
  _hostId: string | null | undefined
): WslMovedProject | null {
  return null
}
