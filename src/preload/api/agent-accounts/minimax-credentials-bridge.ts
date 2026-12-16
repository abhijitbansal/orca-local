import { ipcRenderer } from 'electron'
import type { PreloadApi } from '../../api-types'
import type { MiniMaxCredentialsStatus } from '../../../shared/agent-accounts/usage-credentials/minimax-credentials-status'

export const minimaxCredentialsApi = {
  getStatus: (): Promise<MiniMaxCredentialsStatus> =>
    ipcRenderer.invoke('minimaxCredentials:getStatus'),
  clearCookie: (): Promise<MiniMaxCredentialsStatus> =>
    ipcRenderer.invoke('minimaxCredentials:clearCookie'),
  clearApiKey: (): Promise<MiniMaxCredentialsStatus> =>
    ipcRenderer.invoke('minimaxCredentials:clearApiKey')
} satisfies PreloadApi['minimaxCredentials']
