import type { BrowserCookieSourceSitesResult } from '../../../../../shared/browser/cookies/browser-cookie-source-sites'

/** Sites in the source profile an import would read: this computer's browsers. */
export async function listBrowserCookieImportSourceSites(args: {
  browserFamily: string
  browserProfile: string
}): Promise<BrowserCookieSourceSitesResult> {
  return window.api.browser.sessionListSourceSites({
    browserFamily: args.browserFamily,
    browserProfile: args.browserProfile
  })
}
