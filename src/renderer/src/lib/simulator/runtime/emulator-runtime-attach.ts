import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import { createUnsupportedInLocalBuildError } from '@/runtime/runtime-environment-unsupported'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type { EmulatorStreamInfo } from '@/components/emulator-pane/session/emulator-pane-types'
import { emulatorRuntimeTarget } from './emulator-runtime-target'

/** `emulator.attach` on this computer; a paired server's simulator is never streamed here. */
export async function attachEmulatorOnRuntime<TResult extends { info?: EmulatorStreamInfo }>(
  worktreeId: string,
  params: Record<string, unknown>,
  target: RuntimeClientTarget = emulatorRuntimeTarget(worktreeId)
): Promise<TResult> {
  if (target.kind !== 'local') {
    throw createUnsupportedInLocalBuildError()
  }
  return callRuntimeRpc<TResult>(target, 'emulator.attach', { ...params, worktree: worktreeId })
}
