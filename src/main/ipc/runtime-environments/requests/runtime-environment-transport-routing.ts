// Local-only stub: there is no paired Orca server to call, and a call must never run here instead.
import { LocalOnlyUnsupportedError } from '../../../../shared/local-only-unsupported-error'

export async function callRuntimeEnvironment(..._args: unknown[]): Promise<never> {
  throw new LocalOnlyUnsupportedError('runtime', 'callRuntimeEnvironment')
}
