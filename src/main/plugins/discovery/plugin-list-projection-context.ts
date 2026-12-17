import type { PluginService } from '../plugin-service'

export type PluginListProjectionContext = Pick<
  PluginService,
  'getDiscovered' | 'activationState' | 'workerState' | 'activationError' | 'captureLog'
> & {
  options: Pick<
    PluginService['options'],
    'getPluginConsents' | 'getDisabledPlugins' | 'getPluginKillListEntry'
  >
  contentPacks: {
    commands: Pick<PluginService['contentPacks']['commands'], 'preview'>
  }
}
