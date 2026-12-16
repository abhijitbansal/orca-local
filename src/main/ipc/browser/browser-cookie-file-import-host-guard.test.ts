import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  handlers: new Map<string, (event: unknown, args: unknown) => unknown>(),
  importInto: vi.fn(async () => ({ ok: false, reason: 'stop here' }))
}))

vi.mock('electron', () => ({
  app: { getPath: () => '/unused', on: () => {} },
  BrowserWindow: { fromWebContents: () => null },
  dialog: {},
  session: {},
  webContents: { fromId: () => null },
  ipcMain: {
    handle: (name: string, handler: (event: unknown, args: unknown) => unknown) =>
      mocks.handlers.set(name, handler),
    removeHandler: (name: string) => mocks.handlers.delete(name)
  }
}))
vi.mock('./browser-renderer-trust', () => ({ isTrustedBrowserRenderer: () => true }))
vi.mock('../../browser/sessions/profiles/browser-session-registry', () => ({
  browserSessionRegistry: { getProfile: () => ({ id: 'default', partition: 'persist:local' }) }
}))
vi.mock('../../browser/cookies/route-partition/browser-route-partition-cookie-import', () => ({
  cookieFileImportSource: async () => ({ badge: {}, importInto: mocks.importInto })
}))

import { registerBrowserSessionProfileHandlers } from './browser-session-profile-ipc'

const importCookieFile = (args: unknown): unknown =>
  mocks.handlers.get('browser:session:importCookies')!({ sender: {} }, args)

beforeEach(() => {
  mocks.importInto.mockClear()
  registerBrowserSessionProfileHandlers()
})

it("never puts a removed SSH host's cookie file into the local profile with the same id", async () => {
  await importCookieFile({ profileId: 'default' })
  expect(mocks.importInto).toHaveBeenCalledExactlyOnceWith('persist:local')
  mocks.importInto.mockClear()

  expect(await importCookieFile({ profileId: 'default', sshTargetId: 'box-1' })).toEqual({
    ok: false,
    reason: 'SSH is unsupported in this build.'
  })
  expect(mocks.importInto).not.toHaveBeenCalled()
})
