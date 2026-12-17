import { expect, type Page } from '@stablyai/playwright-test'
import { test as electronTest } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'

type Destination = 'automations' | 'skills'

export function rail(page: Page, destination: Destination | 'workspaces') {
  return page.locator(`[data-app-rail-item="${destination}"]`)
}

export function bands(page: Page) {
  const root = page.locator('[data-rail-page]')
  return {
    root,
    header: root.locator('[data-rail-page-header]'),
    toolbar: root.locator('[data-rail-page-toolbar]')
  }
}

export const test = electronTest

export async function enter(
  page: Page,
  destination: Destination,
  title: string,
  options: { width: number; theme: 'light' | 'dark' }
): Promise<ReturnType<typeof bands>> {
  await page.setViewportSize({ width: options.width, height: 800 })
  await waitForSessionReady(page)
  await page.evaluate(async (theme) => {
    await window.__store!.getState().updateSettings({
      theme,
      experimentalAppRail: true,
      showAutomationsButton: true,
      showSkillsButton: true
    })
  }, options.theme)
  await rail(page, destination).click()
  const chrome = bands(page)
  await expect(chrome.header.getByRole('heading', { name: title, exact: true })).toBeVisible()
  await expect(chrome.header).toHaveCSS('height', '52px')
  return chrome
}

export async function seedAutomations(page: Page): Promise<void> {
  await waitForSessionReady(page)
  await page.evaluate(async () => {
    const repo = window.__store!.getState().repos[0]
    if (!repo) {
      throw new Error('Expected the disposable fixture project')
    }
    for (let index = 1; index <= 20; index += 1) {
      const result = await window.api.runtime.call({
        method: 'automation.create',
        params: {
          name: `Example automation ${String(index).padStart(2, '0')}`,
          prompt: 'Print the example label',
          repo: `id:${repo.id}`,
          agentId: 'codex',
          rrule: 'FREQ=DAILY;BYHOUR=9;BYMINUTE=0',
          dtstart: Date.parse('2099-01-01T09:00:00Z'),
          timezone: 'UTC',
          enabled: false
        }
      })
      if (!result.ok) {
        throw new Error(result.error.message)
      }
    }
  })
}
