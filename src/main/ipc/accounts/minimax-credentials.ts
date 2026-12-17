import { ipcMain } from 'electron'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import {
  clearMiniMaxSessionCookie,
  COOKIE_ENVELOPE_PREFIX,
  getMiniMaxCookiePath,
  getMiniMaxSessionCookieProtection,
  hasMiniMaxSessionCookie
} from '../../minimax/minimax-cookie-store'
import {
  clearMiniMaxApiKey,
  getMiniMaxApiKeyProtection,
  hasMiniMaxApiKey,
  miniMaxApiKeyEnvelopeFile
} from '../../minimax/minimax-api-key-store'
import { savedCredentialUnreadable } from '../../credentials/saved-credential-readability'
import type { MiniMaxCredentialsStatus } from '../../../shared/agent-accounts/usage-credentials/minimax-credentials-status'

// Local-only: a credential saved by an earlier build can be checked and deleted; nothing saves or reads one.
async function getMiniMaxCredentialsStatus(): Promise<MiniMaxCredentialsStatus> {
  const cookieConfigured = await hasMiniMaxSessionCookie()
  const apiKeyConfigured = await hasMiniMaxApiKey()
  return {
    configured: cookieConfigured || apiKeyConfigured,
    cookieConfigured,
    apiKeyConfigured,
    cookieProtection: cookieConfigured ? await getMiniMaxSessionCookieProtection() : null,
    apiKeyProtection: apiKeyConfigured ? await getMiniMaxApiKeyProtection() : null,
    sessionCookieSupported: true,
    cookieUnreadable: cookieConfigured
      ? await savedCredentialUnreadable({
          path: getMiniMaxCookiePath(),
          envelopePrefix: COOKIE_ENVELOPE_PREFIX,
          legacyRaw: true
        })
      : undefined,
    apiKeyUnreadable: apiKeyConfigured
      ? await savedCredentialUnreadable(miniMaxApiKeyEnvelopeFile())
      : undefined
  }
}

export function registerMiniMaxCredentialsHandlers(ipc: IpcHandleRegistrar = ipcMain): void {
  ipc.handle('minimaxCredentials:getStatus', () => getMiniMaxCredentialsStatus())
  ipc.handle('minimaxCredentials:clearCookie', async () => {
    await clearMiniMaxSessionCookie()
    return getMiniMaxCredentialsStatus()
  })
  ipc.handle('minimaxCredentials:clearApiKey', async () => {
    await clearMiniMaxApiKey()
    return getMiniMaxCredentialsStatus()
  })
}
