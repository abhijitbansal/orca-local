import { ipcMain } from 'electron'
import type { IpcHandleRegistrar } from '../lazy-ipc-handle-group'
import {
  clearMiniMaxSessionCookie,
  COOKIE_ENVELOPE_PREFIX,
  getMiniMaxCookiePath,
  getMiniMaxSessionCookieProtection,
  hasMiniMaxSessionCookie,
  saveMiniMaxSessionCookie
} from '../../minimax/minimax-cookie-store'
import {
  clearMiniMaxApiKey,
  getMiniMaxApiKeyProtection,
  hasMiniMaxApiKey,
  miniMaxApiKeyEnvelopeFile,
  saveMiniMaxApiKey
} from '../../minimax/minimax-api-key-store'
import { savedCredentialUnreadable } from '../../credentials/saved-credential-readability'
import type { MiniMaxCredentialsStatus } from '../../../shared/agent-accounts/usage-credentials/minimax-credentials-status'

// Local-only: credentials are saved and cleared on this computer; nothing reads them to ask MiniMax for usage.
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
  ipc.handle('minimaxCredentials:saveCookie', async (_event, cookie: unknown) => {
    // The renderer's type is compile-time only; the value arrives unchecked.
    if (typeof cookie !== 'string') {
      throw new Error('MiniMax session cookie must be a string')
    }
    await saveMiniMaxSessionCookie(cookie)
    return getMiniMaxCredentialsStatus()
  })
  ipc.handle('minimaxCredentials:clearCookie', async () => {
    await clearMiniMaxSessionCookie()
    return getMiniMaxCredentialsStatus()
  })
  ipc.handle('minimaxCredentials:saveApiKey', async (_event, key: unknown) => {
    if (typeof key !== 'string') {
      throw new Error('MiniMax API key must be a string')
    }
    await saveMiniMaxApiKey(key)
    return getMiniMaxCredentialsStatus()
  })
  ipc.handle('minimaxCredentials:clearApiKey', async () => {
    await clearMiniMaxApiKey()
    return getMiniMaxCredentialsStatus()
  })
}
