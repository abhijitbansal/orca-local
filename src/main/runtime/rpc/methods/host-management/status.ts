import { defineMethod, notShared } from '../../core'
import { StatusGetParams } from '../../../../../shared/rpc-contract/host-management/status-params'
import { readHostMachineWithin } from '../../../hosts/platform-probe/runtime-host-machine'
import { MACHINE_NAME_PUBLISH_WAIT_MS } from '../../../hosts/platform-probe/runtime-machine-name'
import { warmGitBashAvailabilityWithin } from '../../../../pty/shell-startup/git-bash'

export const STATUS_METHODS = [
  defineMethod({
    name: 'status.get',
    ...notShared('workspace'),
    params: StatusGetParams,
    handler: async (params, context) => {
      const { runtime, pairedDeviceId } = context
      // Why: a liveness probe needs only an answer; the full status is ~12 KB on every idle probe.
      if (params.probe === true) {
        return { runtimeId: runtime.getRuntimeId(), graphStatus: runtime.getGraphStatus() }
      }
      // Bound friendly-name waiting below the CLI status timeout; slow lookup falls back to hostname, never host-down.
      // Hardware shares that bound; a slow first probe omits hostMachine until a later read.
      const [, hostMachine] = await Promise.all([
        runtime.machineNameReady(),
        readHostMachineWithin(MACHINE_NAME_PUBLISH_WAIT_MS),
        warmGitBashAvailabilityWithin(MACHINE_NAME_PUBLISH_WAIT_MS)
      ])
      return {
        ...runtime.getStatus(),
        ...(hostMachine ? { hostMachine } : {}),
        ...(pairedDeviceId ? { pairedDeviceId } : {}),
        appVersion: process.env.ORCA_APP_VERSION ?? '0.0.0-dev'
      }
    }
  })
]
