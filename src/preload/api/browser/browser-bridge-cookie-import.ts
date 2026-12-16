import { ipcRenderer } from 'electron'
import type { BrowserProfileCookieImportArgs } from '../../../shared/browser/workspaces/browser-workspace-types'
import type { BrowserCookieRefreshTarget } from '../../../shared/browser/cookies/browser-cookie-refresh'
import type { PreloadApi } from '../../api-types'

/** Importing this desktop's browser cookies into a profile's jar. */
export const browserCookieImportApi = {
  sessionImportFromBrowser: (
    args: BrowserProfileCookieImportArgs & {
      browserFamily: string
      browserProfile?: string
      sites?: string[]
    }
  ) => ipcRenderer.invoke('browser:session:importFromBrowser', args),
  sessionListSourceSites: (args: { browserFamily: string; browserProfile?: string }) =>
    ipcRenderer.invoke('browser:session:listSourceSites', args),
  sessionCookieRefreshSource: (target: BrowserCookieRefreshTarget) =>
    ipcRenderer.invoke('browser:session:cookieRefreshSource', target),
  sessionRefreshCookies: (target: BrowserCookieRefreshTarget & { includeChanged?: boolean }) =>
    ipcRenderer.invoke('browser:session:refreshCookies', target)
} satisfies Partial<PreloadApi['browser']>
