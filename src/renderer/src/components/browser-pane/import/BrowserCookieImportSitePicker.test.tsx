// @vitest-environment happy-dom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { BrowserCookieImportSitePicker } from './BrowserCookieImportSitePicker'
import type { BrowserCookieImportSiteScopeState } from './browser-cookie-import-site-scope'

const siteScope: BrowserCookieImportSiteScopeState = {
  pageSite: null,
  scope: { mode: 'chosen', sites: [] },
  setScope: () => {},
  markListLoading: () => {},
  keepChosenIn: () => {},
  sites: () => []
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderPicker(): void {
  render(
    <BrowserCookieImportSitePicker
      source={{ browserFamily: 'chrome', profileDirectory: 'Default', browserLabel: 'Chrome' }}
      siteScope={siteScope}
      disabled={false}
    />
  )
}

it("shows a site-list failure without Electron's IPC wrapper", async () => {
  vi.stubGlobal('api', {
    browser: {
      sessionListSourceSites: () =>
        Promise.reject(
          new Error(
            "Error invoking remote method 'browser:session:listSourceSites': Error: Chrome profile is locked"
          )
        )
    }
  })

  renderPicker()

  expect((await screen.findByRole('alert')).textContent).toBe('Chrome profile is locked')
})
