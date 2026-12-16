// Local-only stub: no server is ever paired; the root stays for callers that pass it to the empty store.
import { app } from 'electron'
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'

export function getRuntimeEnvironmentRegistryRoot(): string {
  return app.getPath('userData')
}

export async function readRegisteredPairingRevision(_environmentId: string): Promise<number> {
  throw new LocalOnlyUnsupportedError('runtime', 'readRegisteredPairingRevision')
}
