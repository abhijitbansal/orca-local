import type { JiraProject } from '../../../../../../shared/jira/jira-types'
import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { TaskSourceContext } from '../../../../../../shared/work-items/task-source-context'

type JiraProjectInventorySource = RuntimeClientTarget | TaskSourceContext

const NO_JIRA_PROJECTS: JiraProject[] = []

// Local-only stub: Jira is removed, so there is never a connection or a project to list.
export function useJiraProjectInventory(_source: JiraProjectInventorySource, _enabled: boolean) {
  return { projects: NO_JIRA_PROJECTS, connected: false, error: null, loading: false }
}
