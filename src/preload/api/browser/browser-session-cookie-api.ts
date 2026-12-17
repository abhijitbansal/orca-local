import type {
  BrowserCookieRefreshSource,
  BrowserCookieRefreshTarget
} from '../../../shared/browser/cookies/browser-cookie-refresh'
import type {
  GoogleCookieClearLocalTarget,
  GoogleCookieClearResult
} from '../../../shared/browser/cookies/browser-google-cookie-clear'
import type { BrowserCookieImportResult } from '../../../shared/browser/workspaces/browser-workspace-types'

export type BrowserSessionCookieApi = {
  sessionResolvePartition: (args: { profileId: string | null }) => Promise<string | null>
  sessionGoogleCookieClearTarget: (args: {
    profileId: string
    environmentId: string | null
  }) => Promise<GoogleCookieClearLocalTarget | null>
  sessionClearGoogleCookies: (
    target: GoogleCookieClearLocalTarget
  ) => Promise<GoogleCookieClearResult>
  /** One profile's jar on this computer. */
  sessionClearCookies: (args: { profileId: string }) => Promise<boolean>
  /** `{ source }` for a jar on this desktop; null when a paired server's jar is the server's own. */
  sessionCookieRefreshSource: (
    target: BrowserCookieRefreshTarget
  ) => Promise<{ source: BrowserCookieRefreshSource | null } | null>
  /** Null when a paired server's jar is the server's own. */
  sessionRefreshCookies: (
    target: BrowserCookieRefreshTarget & { includeChanged?: boolean }
  ) => Promise<BrowserCookieImportResult | null>
}
