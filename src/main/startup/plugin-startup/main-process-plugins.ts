import { join } from 'node:path'
import { PluginImageCache } from '../../plugins/media/plugin-image-cache'
import { getPluginDesktopFrameServices } from '../../plugins/panels/desktop-actions/plugin-frame-desktop-services'
import { pluginHostVersion } from '../../../shared/plugins/installation/plugin-host-version'
import { app } from 'electron'
import { performance } from 'node:perf_hooks'
import { PluginService } from '../../plugins/plugin-service'
import { PluginKillListService } from '../../plugins/catalog/plugin-kill-list-service'
import { createLazyPluginMarketplaceServicesLoader } from './lazy-plugin-marketplace-services'
import { getPluginsDataDir } from '../../plugins/discovery/plugin-discovery'
import { bundledPluginRootForApp } from '../../plugins/bootstrap/plugin-bundled-bootstrap'
import { resolvePluginHostEntryPath } from '../../plugins/workers/parent-process/plugin-host-process'
import { createLazyBundledPluginBootstrapRequester } from './lazy-bundled-plugin-bootstrap'
import {
  bindMainProcessPluginRuntimeAndEvents,
  registerPluginImageProtocol
} from './register-plugin-image-protocol'
import {
  normalizePluginConsents,
  normalizePluginIdList
} from '../../../shared/plugins/approval/plugin-consent-state'
import { logStartupMilestone } from '../diagnostics/startup-diagnostics'
import type { DesktopCore } from '../../core-desktop/desktop-core'
import type { Store } from '../../persistence/loading-store/store'
import { isWorkspaceBoardAvailable } from '../../../shared/settings/workspace-board-availability'
import { PluginStatusBarState } from '../../plugins/status-bar/plugin-status-bar-state'
import { createDesktopPluginAppearance } from '../../plugins/appearance/desktop-plugin-appearance'
import {
  createPluginEditorTypographySource,
  watchPluginEditorTypography
} from '../../plugins/appearance/plugin-editor-typography'

export async function initializeMainProcessPlugins(
  core: DesktopCore,
  store: Store,
  options?: { activatedAtRuntime?: boolean; isDisposed?: () => boolean }
): Promise<void> {
  const { keybindings, runtime } = core
  if (!keybindings || !runtime) {
    throw new Error('Keybindings and runtime must be initialized before plugins')
  }
  const pluginSystemStartupStartedAt = performance.now()
  const pluginsDataDir = getPluginsDataDir(app.getPath('userData'))
  const killListService = new PluginKillListService({ pluginsDataDir })
  core.pluginKillListService = killListService
  await killListService.initialize()
  if (options?.isDisposed?.()) {
    return
  }
  const rollbacks: (() => void)[] = []
  const runRollbacks = (): void => {
    for (const undo of rollbacks.toReversed()) {
      try {
        undo()
      } catch {
        // Best-effort rollback so a later initialization retry starts cleanly.
      }
    }
  }
  try {
    const getPluginBlock = (key: string) => killListService.find(key)
    const pluginImageCache = new PluginImageCache(join(pluginsDataDir, 'image-cache'))
    const ensureMarketplaceServices = createLazyPluginMarketplaceServicesLoader({
      core,
      store,
      pluginsDataDir,
      userDataPath: app.getPath('userData'),
      hostVersion: pluginHostVersion(app.getVersion()),
      imageCache: pluginImageCache,
      getPluginBlock
    })
    core.ensurePluginMarketplaceServices = ensureMarketplaceServices
    const bundledPluginRoot = bundledPluginRootForApp(app)
    const appearance = createDesktopPluginAppearance(
      store,
      () => core.pluginService,
      (cleanup) => rollbacks.push(cleanup)
    )
    rollbacks.push(watchPluginEditorTypography({ store, events: () => core.pluginService }))
    core.pluginService = new PluginService({
      userDataPath: app.getPath('userData'),
      hostVersion: pluginHostVersion(app.getVersion()),
      // Feature flag: with the setting off, discovery returns nothing and no
      // plugin code path runs at all.
      isPluginSystemEnabled: () => store.getSettings().pluginSystemEnabled === true,
      getDisabledPlugins: () => normalizePluginIdList(store.getSettings().disabledPlugins),
      getPluginConsents: () => normalizePluginConsents(store.getSettings().pluginConsents),
      getDevPluginPaths: () => normalizePluginIdList(store.getSettings().devPluginPaths),
      getKeybindings: () => core.keybindings?.getOverrides() ?? {},
      getFloatingWorkspaceShortcutsActive: () =>
        core.keybindings?.committedFloatingWorkspaceShortcutsActive() === true,
      getWorkspaceBoardAvailable: () => isWorkspaceBoardAvailable(store.getSettings()),
      getPluginKillListEntry: getPluginBlock,
      hostEntryPath: resolvePluginHostEntryPath(app.getAppPath(), app.isPackaged),
      getDesktopFrameServices: getPluginDesktopFrameServices,
      statusBar: new PluginStatusBarState(),
      appearance,
      editorTypography: createPluginEditorTypographySource(store),
      bundledPluginRoot
    })
    const pluginService = core.pluginService
    rollbacks.push(registerPluginImageProtocol(core, pluginImageCache))
    const requestBundledPluginBootstrap = createLazyBundledPluginBootstrapRequester(
      core,
      store,
      pluginService,
      bundledPluginRoot
    )
    rollbacks.push(
      store.onSettingsChanged((updates) => {
        if (updates.pluginSystemEnabled === true) {
          requestBundledPluginBootstrap()
        }
        if ('pluginSystemEnabled' in updates || 'devPluginPaths' in updates) {
          // Main owns lifecycle refresh even when a caller crashes before its follow-up refresh.
          void pluginService.refresh().catch((error) => {
            console.warn('[plugins] failed to apply plugin settings change:', error)
          })
        }
      })
    )
    bindMainProcessPluginRuntimeAndEvents({
      pluginService,
      runtime,
      store,
      ensureMarketplaceServices,
      registerRollback: (undo) => rollbacks.push(undo)
    })
    if (options?.isDisposed?.()) {
      runRollbacks()
      return
    }
    // Initialization discovers manifests only; workers/panel reads wait for explicit triggers.
    void core.pluginService
      .initialize()
      .then(() => {
        logStartupMilestone('plugin-system-initialized', {
          durationMs: Number((performance.now() - pluginSystemStartupStartedAt).toFixed(2)),
          installedPlugins: core.pluginService?.getDiscovered().length ?? 0
        })
      })
      .catch((error) => console.warn('[plugins] failed to initialize plugin service:', error))
    requestBundledPluginBootstrap()
  } catch (error) {
    runRollbacks()
    throw error
  }
}
