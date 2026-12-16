import {
  readRuntimeDesktopSidebarFacts,
  CATALOG_EVENTS,
  SIDEBAR_VIEW_UI_FIELDS,
  DESKTOP_WRITE_DOMAINS
} from './sidebar-inputs-desktop-facts'
export { readRuntimeDesktopSidebarFacts } from './sidebar-inputs-desktop-facts'
import type { RuntimeClientEvent } from '../../../shared/remote-runtime/session-graph/runtime-client-events'
import type { RuntimeStore } from '../construction/runtime-store-contract'
import { savedWorkspaceCatalog } from '../../persistence/profile-save-domains'

import type { OrcaRuntimeWithSidebarTemporal } from './orca-runtime-sidebar-temporal'
import type { WorkspaceLifecycleQueue } from '../workspaces/lifecycle/workspace-lifecycle-queue'
import type { WorkspaceRowsProducer } from './workspace-rows/workspace-rows-producer'
import type { RepoIconDataUrls } from './repo-icons/repo-icon-data-urls'
import type { SidebarInputsFeedDomain } from './feed/sidebar-inputs-feed'
import { readStoreInstallationId } from '../hosts/platform-probe/host-descriptor'
import { getCanonicalUserDataPath } from '../../persistence/loading-store/user-data-path'
import { readSidebarProjectCatalog } from './catalog/sidebar-project-catalog'
import { keyWorkspaceActivityByRow } from '../../../shared/sidebar-list/feed-facts/workspace-activity-facts'

export type SidebarInputsFeedSources = {
  facts: OrcaRuntimeWithSidebarTemporal
  workspaceLifecycle: WorkspaceLifecycleQueue
  workspaceRows: WorkspaceRowsProducer
  repoIcons: Pick<RepoIconDataUrls, 'idsByRepo'>
  store: () => RuntimeStore | null
  onClientEvent: (
    listener: (event: RuntimeClientEvent) => void,
    options: { consumesTerminalSideEffects: false }
  ) => () => void
  onInstallationIdLoaded?: (installationId: string) => void
}

/** Every merged producer's snapshot, keyed per entity: a change re-sends only what it touched. */
export function sidebarInputsFeedDomains(
  sources: SidebarInputsFeedSources
): SidebarInputsFeedDomain[] {
  const { facts, workspaceLifecycle, workspaceRows } = sources
  const urgent = { urgent: true }
  const watchCatalog = (changed: () => void): (() => void) =>
    sources.onClientEvent(
      (event) => {
        if (CATALOG_EVENTS.has(event.type)) {
          changed()
        }
      },
      { consumesTerminalSideEffects: false }
    )
  // Why: until the id loads, cross-store children stay standalone; its arrival is a desktop change.
  let installationId: string | undefined
  const installationLoaded = readStoreInstallationId(null, getCanonicalUserDataPath()).then(
    (id) => {
      installationId = id
      if (id) {
        sources.onInstallationIdLoaded?.(id)
      }
    }
  )
  const requireStore = (): RuntimeStore => {
    const store = sources.store()
    if (!store) {
      throw new Error('no store')
    }
    return store
  }
  return [
    {
      name: 'activity',
      read: () => {
        const rows = workspaceRows.snapshot()?.rows
        if (!rows) {
          return null
        }
        return {
          // This host's session tabs and agents are by bare id, so a same-id pair it lists share them.
          ...keyWorkspaceActivityByRow(facts.getWorkspaceActivityFacts().facts, rows)
        }
      },
      ready: () => workspaceRows.ready(),
      watch: (changed) => {
        const detaches = [
          facts.workspaceActivityFacts.revision.onChange(changed),
          workspaceRows.revision.onChange(changed)
        ]
        return () => detaches.forEach((detach) => detach?.())
      }
    },
    {
      name: 'temporal',
      read: () => {
        const { sessionId, retention } = facts.getSidebarTemporalSnapshot()
        return { sessionId, retention }
      },
      watch: (changed) => facts.onSidebarTemporalChange(changed)
    },
    {
      // The queue's creates, as the creations readers read them.
      name: 'creations',
      read: () => workspaceLifecycle.creationsSnapshot().creations,
      // An accepted command shows at once.
      watch: (changed) => workspaceLifecycle.revision.onChange(() => changed(urgent))
    },
    {
      // Each workspace's running, waiting or paused lifecycle command, keyed host-qualified.
      name: 'inProgress',
      read: () => workspaceLifecycle.hints(),
      watch: (changed) => workspaceLifecycle.revision.onChange(() => changed(urgent))
    },
    {
      name: 'workspaces',
      read: () => workspaceRows.snapshot()?.rows ?? null,
      watch: (changed) => workspaceRows.revision.onChange(changed),
      ready: () => workspaceRows.ready()
    },
    {
      // The imported card and new-external inbox inputs; no reader yet.
      name: 'detected',
      read: () => facts.detectedCheckouts.snapshot(),
      // No ready: a phone's first read never waits on every repo's listing.
      watch: (changed) => facts.detectedCheckouts.watch(() => changed())
    },
    {
      // Live terminal content per workspace; no reader yet.
      name: 'liveContent',
      read: () => facts.workspaceLiveContent.snapshot(),
      watch: (changed) => facts.workspaceLiveContent.revision.onChange(changed)
    },
    {
      // The sidebar view settings; no reader yet (each still reads ui.get).
      name: 'view',
      read: () => {
        const ui = requireStore().getUI?.()
        return ui ? Object.fromEntries(SIDEBAR_VIEW_UI_FIELDS.map((key) => [key, ui[key]])) : {}
      },
      watch: (changed) => sources.store()?.onUIChanged?.(() => changed(urgent)) ?? (() => {})
    },
    {
      name: 'desktop',
      // Each field its own entity.
      read: () => readRuntimeDesktopSidebarFacts(requireStore(), installationId),
      watch: (changed) => {
        const store = sources.store()
        const detaches = [
          watchCatalog(changed),
          store?.onWorkspaceSessionWritten?.(() => changed()),
          // Pins, settings (saved with or without notifying), UI, and catalog saves (repos, folders, SSH).
          store?.onStateWritten?.((domains, options) => {
            if (
              !options?.onlyExternalConversationLinks &&
              (savedWorkspaceCatalog(domains) ||
                DESKTOP_WRITE_DOMAINS.some((domain) => domains?.includes(domain)))
            ) {
              changed(urgent)
            }
          })
        ]
        let watching = true
        void installationLoaded.then(() => {
          if (watching && installationId !== undefined) {
            changed()
          }
        })
        return () => {
          watching = false
          detaches.forEach((detach) => detach?.())
        }
      }
    },
    {
      // Each field its own entity, so a reader holds the catalog only once it is whole.
      name: 'projectCatalog',
      read: () => readSidebarProjectCatalog(requireStore(), []),
      watch: (changed) => {
        const detaches = [
          watchCatalog(changed),
          // Manual repo order and project order live in the UI state.
          sources.store()?.onUIChanged?.(() => changed()),
          // Some catalog writes (a project rename) announce no event.
          sources.store()?.onStateWritten?.((domains, options) => {
            if (!options?.onlyExternalConversationLinks && savedWorkspaceCatalog(domains)) {
              changed()
            }
          })
        ]
        return () => detaches.forEach((detach) => detach?.())
      }
    },
    {
      // Ids only: a reader fetches the images through sidebarInputs.repoIcons.
      name: 'repoIcons',
      read: () => sources.repoIcons.idsByRepo(),
      watch: watchCatalog
    }
  ]
}
