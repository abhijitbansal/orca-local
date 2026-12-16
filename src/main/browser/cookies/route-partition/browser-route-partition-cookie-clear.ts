import { session } from 'electron'
import { restoreBrowserRoutePartitionSessionCookies } from '../session-restore/browser-session-cookie-route-restore'
import { routeSnapshotPath } from '../session-restore/browser-session-cookie-snapshot-file'

/** Clears a route jar (This-device pages) durably; throws when it couldn't. */
export async function clearRoutePartitionCookies(partition: string): Promise<void> {
  // Forget first, like the badge, so quitting mid-clear can't leave a Refresh behind.
  const { forgetCookieImportRecord } = await import('../refresh/browser-cookie-import-record')
  await forgetCookieImportRecord(partition)
  // A route jar restores its saved session cookies lazily; a later restore would undo this clear.
  await restoreBrowserRoutePartitionSessionCookies(partition)
  const { clearBrowserCookieJar } = await import('../session-restore/browser-session-cookie-clear')
  await clearBrowserCookieJar(session.fromPartition(partition), routeSnapshotPath(partition))
  void import('../sign-in-import/browser-sign-in-import-memory')
    .then(({ forgetSignInImportPartition }) => forgetSignInImportPartition(partition, false))
    .catch(() => {})
}
