// Local-only stub: WSL hosts deploy an Orca server into a distro, which this build never does, so the
// gate is always closed.
import type { WslHostsSetting } from '../../../shared/remote-runtime/wsl-hosts/wsl-hosts-setting'

export type WslHostsResolvedGate = {
  state: 'closed'
  policy: null
  movedProjects: 'keep'
  bridgeOffline?: boolean
}

export function resolvedWslHostsGate(): WslHostsResolvedGate {
  return { state: 'closed', policy: null, movedProjects: 'keep', bridgeOffline: false }
}

export function wslHostsWindowArguments(): string[] {
  return []
}

export function wslHostsOptedIn(_settings: WslHostsSetting | null | undefined): boolean {
  return false
}

export function wslHostsGateOpen(): boolean {
  return false
}

export function onWslHostsNewWorkChanged(_listener: () => void): () => void {
  return () => {}
}

export function wslHostsServing(): boolean {
  return false
}

/** A persisted WSL host stays on disk but is never listed or reached. */
export function isGatedOffWslHost(environment: {
  orcadDeployment?: { kind?: string } | null
}): boolean {
  return environment.orcadDeployment?.kind === 'wsl'
}
