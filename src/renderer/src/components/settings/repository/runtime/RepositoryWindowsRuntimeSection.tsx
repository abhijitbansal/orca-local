import type { GlobalSettings } from '../../../../../../shared/settings/global-settings-types'
import type { Project, ProjectUpdateArgs } from '../../../../../../shared/project/project-types'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import { SearchableSetting } from '../../section-layout/SearchableSetting'

import { type SettingsSearchEntry, matchesSettingsSearch } from '../../search/settings-search'
import { searchKeywords } from '../../search/settings-search-keywords'
import { ProjectWindowsRuntimeSetting } from './ProjectWindowsRuntimeSetting'
import type { ProjectRuntimeSessionSummary } from './repository-runtime-session-summary'
import { useTranslate } from '@/i18n/use-translate'
import { WslDriveProjectGitRow } from '../../../wsl-drive-project/WslDriveProjectGitRow'
import { useWslHostsAcceptNewWork } from '../../../../runtime/hosts/wsl/use-wsl-hosts-enabled'
import { resolveProjectExecutionRuntime } from '../../../../../../shared/execution-host/project-execution-runtime'
import { isGitRepoKind } from '../../../../../../shared/repository/repo-kind'

type RepositoryWindowsRuntimeSectionProps = {
  repo?: Pick<Repo, 'id' | 'path' | 'connectionId' | 'executionHostId' | 'kind'>
  repoDisplayName: string
  project: Project | null
  settings: Pick<GlobalSettings, 'localWindowsRuntimeDefault'> | null
  isLocalWindowsProject: boolean
  wslAvailable: boolean
  wslDistros: string[]
  wslCapabilitiesLoading: boolean
  runtimeSessionSummary?: ProjectRuntimeSessionSummary
  updateProject?: (
    projectId: string,
    updates: ProjectUpdateArgs['updates']
  ) => void | Promise<unknown>
  forceVisible: boolean
  searchQuery: string
  searchEntries: SettingsSearchEntry[]
}

export function RepositoryWindowsRuntimeSection({
  repo,
  repoDisplayName,
  project,
  settings,
  isLocalWindowsProject,
  wslAvailable,
  wslDistros,
  wslCapabilitiesLoading,
  runtimeSessionSummary,
  updateProject,
  forceVisible,
  searchQuery,
  searchEntries
}: RepositoryWindowsRuntimeSectionProps): React.JSX.Element | null {
  const t = useTranslate()
  // D1c ships with WSL hosts; serve-only, a live block or the setting off hide its offers, as main
  // refuses them. A project already on Git for Windows still shows that state.
  const d1cAvailable = useWslHostsAcceptNewWork()
  if (!settings || !project || !updateProject || !isLocalWindowsProject) {
    return null
  }

  return (
    <SearchableSetting
      title={t('auto.components.settings.RepositoryPane.41ccd99b57', 'Project runtime')}
      description={t(
        'auto.components.settings.RepositoryPane.projectRuntimeDescription',
        'Choose whether this project runs on Windows or WSL.'
      )}
      keywords={searchKeywords(
        [
          repoDisplayName,
          { key: 'auto.components.settings.repository.search.runtime', fallback: 'runtime' },
          { key: 'auto.components.settings.repository.search.execution', fallback: 'execution' },
          {
            key: 'auto.components.settings.repository.search.windowsHost',
            fallback: 'windows host'
          },
          { key: 'auto.components.settings.repository.search.wsl', fallback: 'wsl' },
          { key: 'auto.components.settings.repository.search.distro', fallback: 'distro' },
          {
            key: 'auto.components.settings.repository.search.agentRuntime',
            fallback: 'agent runtime'
          },
          {
            key: 'auto.components.settings.repository.search.skillRuntime',
            fallback: 'skill runtime'
          }
        ],
        t
      )}
      className="space-y-3"
      forceVisible={forceVisible || matchesSettingsSearch(searchQuery, searchEntries)}
    >
      <ProjectWindowsRuntimeSetting
        project={project}
        settings={settings}
        isLocalWindowsProject={isLocalWindowsProject}
        wslAvailable={wslAvailable}
        wslDistros={wslDistros}
        wslCapabilitiesLoading={wslCapabilitiesLoading}
        runtimeSessionSummary={runtimeSessionSummary}
        updateProject={updateProject}
      />
      {repo && isGitRepoKind(repo) && !wslCapabilitiesLoading ? (
        <WslDriveProjectGitRow
          projectId={project.id}
          repoIds={project.sourceRepoIds}
          repoPath={repo.path}
          acceptsNewWork={d1cAvailable}
          resolution={resolveProjectExecutionRuntime({
            appPlatform: 'win32',
            projectId: project.id,
            projectRuntimePreference: project.localWindowsRuntimePreference,
            globalWindowsRuntimeDefault: settings.localWindowsRuntimeDefault,
            wslAvailable,
            availableWslDistros: wslDistros
          })}
          updateProject={updateProject}
        />
      ) : null}
    </SearchableSetting>
  )
}
