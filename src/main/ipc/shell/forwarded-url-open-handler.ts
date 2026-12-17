import { ipcMain } from 'electron'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import type { ForwardedUrlOpenResult } from '../../../shared/workspace/ports/forwarded-url-open'

// Why: SSH and paired port forwards are not part of this build, so no forwarded URL is ever openable.
export function registerForwardedUrlOpenHandler(ipc: IpcHandleRegistrar = ipcMain): void {
  ipc.handle('shell:openForwardedUrl', async (): Promise<ForwardedUrlOpenResult> => ({
    opened: false
  }))
}
