import { describe, expect, it } from 'vitest'
import {
  buildBrowserImportSourceOptions,
  defaultBrowserImportSourceOption,
  type DetectedImportBrowser
} from './browser-data-import-model'

const CHROME_MULTI_PROFILE: DetectedImportBrowser = {
  family: 'chrome',
  label: 'Google Chrome',
  profiles: [
    { name: 'Person 1', directory: 'Default' },
    { name: 'Work', directory: 'Profile 1', account: 'alex@example.com' },
    { name: 'Personal', directory: 'Profile 2', account: 'sam@example.org' }
  ],
  selectedProfile: 'Default'
}

describe('defaultBrowserImportSourceOption', () => {
  it('falls back to the primary browser selectedProfile', () => {
    const browsers: DetectedImportBrowser[] = [
      {
        ...CHROME_MULTI_PROFILE,
        selectedProfile: 'Profile 2'
      },
      {
        family: 'firefox',
        label: 'Firefox',
        profiles: [{ name: 'default-release', directory: 'default-release' }],
        selectedProfile: 'default-release'
      }
    ]
    const options = buildBrowserImportSourceOptions(browsers)

    expect(defaultBrowserImportSourceOption(browsers, options)?.profileDirectory).toBe('Profile 2')
  })

  it('handles non-Chromium browsers without accounts and empty lists', () => {
    const firefoxOnly: DetectedImportBrowser[] = [
      {
        family: 'firefox',
        label: 'Firefox',
        profiles: [
          { name: 'dev-edition', directory: 'dev-edition' },
          { name: 'default-release', directory: 'default-release' }
        ],
        selectedProfile: 'default-release'
      }
    ]
    const options = buildBrowserImportSourceOptions(firefoxOnly)

    expect(defaultBrowserImportSourceOption(firefoxOnly, options)?.profileDirectory).toBe(
      'default-release'
    )
    expect(defaultBrowserImportSourceOption([], [])).toBeNull()
  })
})
