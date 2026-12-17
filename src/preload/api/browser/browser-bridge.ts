import { browserGuestRegistrationAndDownloadsApi } from './browser-bridge-guest-registration-and-downloads'
import { browserSiteDisplayApi } from './browser-bridge-site-display'
import { browserCookieImportApi } from './browser-bridge-cookie-import'
import { browserPageInteractionAndSessionsApi } from './browser-bridge-page-interaction-and-sessions'
import { browserExtensionsApi } from './browser-bridge-extensions'
import { browserExtensionToolbarApi } from './browser-bridge-extension-toolbar'
import { browserExtensionSidePanelApi } from './browser-bridge-extension-side-panels'
import { browserExtensionContextMenuApi } from './browser-bridge-extension-context-menu'
import { browserPasskeyRequestsApi } from './browser-bridge-passkey-requests'
import { browserSignInImportApi } from './browser-bridge-sign-in-import'
import type { PreloadApi } from '../../api-types'

export const browserApi = {
  ...browserGuestRegistrationAndDownloadsApi,
  ...browserSiteDisplayApi,
  ...browserPageInteractionAndSessionsApi,
  ...browserCookieImportApi,
  ...browserExtensionsApi,
  ...browserExtensionToolbarApi,
  ...browserExtensionSidePanelApi,
  ...browserExtensionContextMenuApi,
  ...browserPasskeyRequestsApi,
  ...browserSignInImportApi
} satisfies PreloadApi['browser']
