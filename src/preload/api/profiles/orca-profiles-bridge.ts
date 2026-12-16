import { ipcRenderer } from 'electron'
import type { PreloadApi } from '../../api-types'
import type {
  OrcaProfileListResult,
  SwitchOrcaProfileResult,
  TransferOrcaProfileProjectResult
} from '../../../shared/orca-profiles/orca-profiles'
import { prepareAndInvokeAppRestart } from '../../renderer/restart/renderer-restart-wiring'
import { awaitBeforeUnloadCheckpoint } from '../../renderer/renderer-runtime'

export const orcaProfilesApi = {
  initialManagedDevice: process.argv.includes('--orca-managed-device'),
  list: () => ipcRenderer.invoke('orcaProfiles:list'),
  createLocal: (args) => ipcRenderer.invoke('orcaProfiles:createLocal', args),
  switchProfile: (args) =>
    prepareAndInvokeAppRestart(
      window,
      (): Promise<SwitchOrcaProfileResult> => ipcRenderer.invoke('orcaProfiles:switch', args),
      awaitBeforeUnloadCheckpoint,
      (result) => result.status !== 'already-active'
    ),
  transferProject: async (args) => {
    const invoke = (): Promise<TransferOrcaProfileProjectResult> =>
      ipcRenderer.invoke('orcaProfiles:transferProject', args)
    if (args.mode !== 'move') {
      return invoke()
    }
    const current: OrcaProfileListResult = await ipcRenderer.invoke('orcaProfiles:list')
    if (args.sourceProfileId !== current.activeProfileId) {
      return invoke()
    }
    return prepareAndInvokeAppRestart(
      window,
      invoke,
      awaitBeforeUnloadCheckpoint,
      (result) => result.status === 'transferred' && result.appExit !== undefined
    )
  },
  findProjectProfiles: (args) => ipcRenderer.invoke('orcaProfiles:findProjectProfiles', args)
} satisfies PreloadApi['orcaProfiles']
