import { openAppHttpLink } from '@/lib/browser/navigation/app-http-link-open'
import {
  normalizeExternalBrowserUrl,
  redactKagiSessionToken
} from '../../../../../shared/browser/navigation/browser-url'
import { isLoopbackBrowserUrl } from '../../../../../shared/browser/navigation/loopback-browser-url'
import { getRemoteRoutedOpenableExternalUrl } from './browser-page-url-display'

/** Resolves ⋯ › Open in default browser for any URL on a paired server's page; null when nothing can open. */
export function useServerPageOpenExternalResolver(
  _environmentId: string,
  worktreeId: string
): (pageUrl: string) => (() => void) | null {
  return (pageUrl: string): (() => void) | null => {
    const url = normalizeExternalBrowserUrl(redactKagiSessionToken(pageUrl))
    // The server's own localhost has no forward to this computer in this build.
    if (url && isLoopbackBrowserUrl(url)) {
      return null
    }
    const publicUrl = getRemoteRoutedOpenableExternalUrl(pageUrl)
    return publicUrl
      ? () => void openAppHttpLink(publicUrl, { worktreeId, destination: 'system' })
      : null
  }
}

/** ⋯ › Open in default browser for a paired server's page; null when nothing can open. */
export function useServerPageOpenExternal(
  pageUrl: string,
  environmentId: string,
  worktreeId: string
): (() => void) | null {
  return useServerPageOpenExternalResolver(environmentId, worktreeId)(pageUrl)
}
