import { collapseHomePath } from '../../shared/skills/bundled/bundled-skill-locations'
import type {
  OrcaUninstallPlan,
  OrcaUninstallSimpleEntry
} from '../../shared/uninstall/orca-uninstall-types'
import { daemonRuntimeDirFor } from '../daemon/endpoint/publication/daemon-runtime-dir'
import type { OrcaUninstallHost } from './orca-uninstall-cleanup'
import { orcaUninstallErrorText as errorText } from './orca-uninstall-error-text'

export async function terminalDaemonEntry(
  host: OrcaUninstallHost
): Promise<OrcaUninstallSimpleEntry | null> {
  return (await host.isTerminalDaemonLive().catch(() => false))
    ? {
        location: collapseHomePath(daemonRuntimeDirFor(host.userDataPath), host.homeDir),
        state: 'present',
        detail: null
      }
    : null
}

export async function runTerminalDaemon(
  plan: OrcaUninstallPlan,
  host: OrcaUninstallHost
): Promise<OrcaUninstallSimpleEntry | null> {
  const entry = plan.terminalDaemon
  if (!entry || entry.state === 'removed') {
    return entry
  }
  try {
    await host.stopTerminalDaemon()
    return { ...entry, state: 'removed', detail: null }
  } catch (error) {
    return { ...entry, state: 'error', detail: errorText(error) }
  }
}
