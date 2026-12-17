// Local-only stub: no Orca account means no team, so no team rule limits or requires a plugin.
import type {
  PluginBlockNotice,
  PluginKillListEntry
} from '../../../shared/plugins/catalog/plugin-kill-list'
import type {
  PluginInstallSource,
  PluginLockEntry
} from '../../../shared/plugins/installation/plugin-install-lockfile'

export function teamAllowsMemberPluginSource(): boolean {
  return true
}

export function assertTeamAllowsUncatalogedPlugin(): void {}

export function teamAllowsPluginInstallSource(_source: PluginInstallSource): boolean {
  return true
}

export function findTeamPluginBlock(
  _pluginKey: string
): (PluginKillListEntry & PluginBlockNotice) | null {
  return null
}

export function getRequiredTeamPlugins(): readonly string[] | undefined {
  return undefined
}

export function teamDevelopmentPluginError(_pluginKey: string): string | null {
  return null
}

export function isRequiredTeamPluginInstall(
  _entry: Pick<PluginLockEntry, 'pluginKey' | 'version' | 'source'> | undefined
): boolean {
  return false
}

export function assertPluginIsNotRequired(_entry: PluginLockEntry | undefined): void {}
