import { join } from 'node:path'
import {
  CHROMIUM_BROWSERS,
  browserRootPath,
  isSafeBrowserProfileDirectory,
  type DetectedBrowser
} from '../cookies/sources/browser-cookie-source-profiles'
import { isBrowserExtensionSupportEnabled } from '../extensions/browser-extension-support'
import { setBrowserExtensionEnabled } from '../extensions/browser-extension-management'
import { getBrowserExtensionInstallStore } from '../extensions/installation/browser-extension-install-store'
import { notifyBrowserExtensionListChanged } from '../extensions/installation/browser-extension-list-changes'
import { isBrowserExtensionEnabledInProfile } from '../extensions/profile-sessions/browser-extension-enabled-in-profile'
import {
  classifyChromiumProfileExtensions,
  readExtensionSettingsMap
} from './browser-extensions-discovery'
import { translateMain as t } from '../../i18n/main-i18n'

export type BrowserExtensionImportSkippedItem = {
  id: string
  name: string
  reason: string
}

export type BrowserExtensionsImportCategoryResult = {
  status: 'success' | 'warning' | 'error'
  installedCount: number
  alreadyInstalledCount: number
  installedNames: string[]
  skippedItems: BrowserExtensionImportSkippedItem[]
  error?: string
}

function emptyExtensionError(error: string): BrowserExtensionsImportCategoryResult {
  return {
    status: 'error',
    installedCount: 0,
    alreadyInstalledCount: 0,
    installedNames: [],
    skippedItems: [],
    error
  }
}

const extensionImportCanceledReason = (): string =>
  t('browser.import.extensions.importCanceled', 'Import was canceled')

export async function importBrowserExtensionsFromProfile(
  browser: DetectedBrowser,
  profileId: string,
  options: {
    renderer: Electron.WebContents
    signal?: AbortSignal
    waitBeforePrompt?: Promise<void>
  }
): Promise<BrowserExtensionsImportCategoryResult> {
  if (!isBrowserExtensionSupportEnabled()) {
    return emptyExtensionError(
      t('browser.import.extensions.turnedOff', 'Browser extensions are turned off in Settings.')
    )
  }

  const def = CHROMIUM_BROWSERS.find((entry) => entry.family === browser.family)
  const root = def ? (browser.rootPath ?? (await browserRootPath(def))) : null
  if (!def || !root || !isSafeBrowserProfileDirectory(browser.selectedProfile)) {
    return emptyExtensionError(
      t(
        'browser.import.extensions.cantImportFromBrowser',
        "Extensions can't be imported from {{browser}}.",
        { browser: browser.label }
      )
    )
  }

  const profileDir = join(root, browser.selectedProfile)
  const settings = await readExtensionSettingsMap(profileDir)
  if (!settings) {
    return emptyExtensionError(
      t(
        'browser.import.extensions.couldNotReadList',
        "Could not read {{browser}}'s extension list.",
        { browser: browser.label }
      )
    )
  }

  const classified = await classifyChromiumProfileExtensions(settings, profileDir)
  const skippedItems: BrowserExtensionImportSkippedItem[] = []
  const installedNames: string[] = []
  let installedCount = 0
  let alreadyInstalledCount = 0
  let listChanged = false
  let notInstalledCount = 0
  let anyItemFailed = false

  for (const item of classified) {
    if (item.kind === 'skipped') {
      skippedItems.push({ id: item.id, name: item.name, reason: item.reason })
      continue
    }
    if (isBrowserExtensionEnabledInProfile(profileId, item.id)) {
      alreadyInstalledCount += 1
      continue
    }
    const existing = getBrowserExtensionInstallStore().get(item.id)
    if (!existing) {
      // Orca downloads nothing: only extensions already installed here can be turned on.
      notInstalledCount += 1
      skippedItems.push({
        id: item.id,
        name: item.name,
        reason: t(
          'browser.import.extensions.notInstalledLocally',
          'This extension is not installed in Orca and extensions are not downloaded.'
        )
      })
      continue
    }
    if (options.signal?.aborted) {
      skippedItems.push({
        id: item.id,
        name: existing.name || item.name,
        reason: extensionImportCanceledReason()
      })
      continue
    }
    const enabled = await setBrowserExtensionEnabled(profileId, item.id, true)
    if (enabled.ok) {
      installedCount += 1
      installedNames.push(existing.name || item.name)
      listChanged = true
    } else {
      anyItemFailed = true
      skippedItems.push({ id: item.id, name: existing.name || item.name, reason: enabled.error })
    }
  }

  if (listChanged) {
    notifyBrowserExtensionListChanged()
  }

  const totalHandled = installedCount + alreadyInstalledCount
  const status =
    skippedItems.length === 0
      ? 'success'
      : totalHandled > 0 || (notInstalledCount === skippedItems.length && !anyItemFailed)
        ? 'warning'
        : 'error'

  return {
    status,
    installedCount,
    alreadyInstalledCount,
    installedNames,
    skippedItems,
    ...(status === 'error'
      ? {
          error: t(
            'browser.import.extensions.importFailed',
            "Extensions couldn't be imported from {{browser}}.",
            { browser: browser.label }
          )
        }
      : {})
  }
}
