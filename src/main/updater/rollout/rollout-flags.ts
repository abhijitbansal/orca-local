// Local-only: upstream can flip these flags from its server. This build never asks, so each flag keeps
// the value a stable release ships with. `legacy-journal-delete` is irreversible and stays off.
export const ROLLOUT_FLAG_NAMES = [
  'mac-menu-bar-helper',
  'shared-codex-servers',
  'journal-stored-output-writes',
  'journal-text-tail-writes',
  'legacy-journal-delete'
] as const
export type RolloutFlagName = (typeof ROLLOUT_FLAG_NAMES)[number]
export type RolloutFlagEntry = { state: 'default' | 'off' | 'on' }
export type RolloutConfig = Partial<Record<RolloutFlagName, RolloutFlagEntry>>
export type RolloutFlagContext = {
  config: RolloutConfig | null
  appVersion: string
  installId: string | null
}

const STABLE_ON: ReadonlySet<RolloutFlagName> = new Set([
  'journal-stored-output-writes',
  'journal-text-tail-writes'
])

export function resolveRolloutFlag(name: RolloutFlagName, _context: RolloutFlagContext): boolean {
  return STABLE_ON.has(name)
}

export function setRolloutInstallId(_installId: string | null): void {}

export function rolloutInstallId(): string | null {
  return null
}

export function onRolloutConfigReceived(_listener: (config: RolloutConfig) => void): () => void {
  return () => {}
}

export function loadCachedRolloutConfig(): Promise<void> {
  return Promise.resolve()
}

export function cachedRolloutConfig(): RolloutConfig | null {
  return null
}

export function latestRolloutConfig(): RolloutConfig | null {
  return null
}
