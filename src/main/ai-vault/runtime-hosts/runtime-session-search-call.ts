import { LocalOnlyUnsupportedError } from '../../../shared/local-only-unsupported-error'

// Local-only build: AI Vault search runs on this computer; a saved runtime host id fails closed.
export async function callRuntimeSessionSearch(
  _userDataPath: string,
  _environmentId: string,
  method: string,
  _params: Record<string, unknown>
): Promise<never> {
  throw new LocalOnlyUnsupportedError('runtime', method)
}
