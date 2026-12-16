import type { BrowserSlice, BrowserSliceGet, BrowserSliceSet } from '../browser-slice-contract'
import type { BrowserCookieImportResult } from '../../../../../../shared/browser/workspaces/browser-workspace-types'
import { selectExecutionHostDisplayLabel } from '@/runtime/hosts/display/execution-host-display-label'
import {
  getBrowserSettingsHostId,
  browserImportStateForHostUpdate,
  retainCookieImportExecutionHost
} from '../hosts/browser-host-state'
import { browserCookieImportFailureText } from '@/lib/browser/cookies/browser-cookie-import-error-copy'
import { pageCookieImportHostId } from './browser-page-cookie-import-route'
import { isLocalCookieHost, refusedRemovedHostCookieImport } from './browser-removed-host-cookies'
import { notifyCookieRefreshSourcesChanged } from '@/lib/browser/cookies/browser-cookie-refresh-events'

export function createBrowserCookieImportActions(
  set: BrowserSliceSet,
  get: BrowserSliceGet
): Pick<BrowserSlice, 'importCookiesFromBrowser' | 'clearBrowserProfileCookies'> {
  return {
    importCookiesFromBrowser: async (
      profileId,
      browserFamily,
      browserProfile?,
      pageRoute?,
      sites?
    ) => {
      const siteScope = sites ? { sites: [...sites] } : {}
      const initialState = get()
      const hostId = pageCookieImportHostId(pageRoute) ?? getBrowserSettingsHostId(initialState)
      const executionHostLabel = selectExecutionHostDisplayLabel(initialState, hostId)
      if (!isLocalCookieHost(hostId)) {
        return refusedRemovedHostCookieImport(hostId, executionHostLabel)
      }
      set((state) =>
        browserImportStateForHostUpdate(state, hostId, {
          profileId,
          status: 'importing',
          summary: null,
          error: null
        })
      )
      try {
        const result: BrowserCookieImportResult = await window.api.browser.sessionImportFromBrowser(
          {
            profileId,
            browserFamily,
            browserProfile,
            ...siteScope
          }
        )
        if (result.ok) {
          get().recordFeatureInteraction?.('cookie-import')
          set((state) =>
            browserImportStateForHostUpdate(state, hostId, {
              profileId,
              status: 'success',
              summary: result.summary,
              error: null
            })
          )
          await get()
            .fetchBrowserSessionProfiles(hostId)
            .catch(() => {})
          notifyCookieRefreshSourcesChanged()
        } else {
          set((state) =>
            browserImportStateForHostUpdate(state, hostId, {
              profileId,
              status: 'error',
              summary: null,
              error: browserCookieImportFailureText(result)
            })
          )
        }
        return retainCookieImportExecutionHost(result, hostId, executionHostLabel, 'client')
      } catch (err) {
        const reason = String((err as Error)?.message ?? err)
        set((state) =>
          browserImportStateForHostUpdate(state, hostId, {
            profileId,
            status: 'error',
            summary: null,
            error: reason
          })
        )
        return retainCookieImportExecutionHost(
          { ok: false as const, reason },
          hostId,
          executionHostLabel,
          'client'
        )
      }
    },

    clearBrowserProfileCookies: async ({ hostId, profileId }) => {
      if (!isLocalCookieHost(hostId)) {
        return false
      }
      const ok = await window.api.browser.sessionClearCookies({ profileId }).catch(() => false)
      if (ok) {
        get().recordFeatureInteraction?.('cookie-import')
      }
      // Even a partial clear drops a badge, so the rows re-read either way.
      await get()
        .fetchBrowserSessionProfiles(hostId)
        .catch(() => {})
      notifyCookieRefreshSourcesChanged()
      return ok
    }
  }
}
