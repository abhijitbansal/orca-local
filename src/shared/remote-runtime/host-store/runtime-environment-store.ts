// Local-only stub: this build pairs with no other Orca server, so none is listed and resolving a
// saved one fails closed rather than falling back to this computer.
import { LocalOnlyUnsupportedError } from '../../local-only-unsupported-error'
import type { KnownRuntimeEnvironment } from '../host-catalog/runtime-environments'

export async function listEnvironments(_userDataPath: string): Promise<KnownRuntimeEnvironment[]> {
  return []
}

export async function resolveEnvironment(
  _userDataPath: string,
  _selector: string
): Promise<KnownRuntimeEnvironment> {
  throw new LocalOnlyUnsupportedError('runtime', 'resolveEnvironment')
}
