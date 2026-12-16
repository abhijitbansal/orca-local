import { describe, expect, it, vi } from 'vitest'
import type { IpcHandleListener } from '../lazy-ipc-handle-group'

vi.mock('electron', () => ({ ipcMain: { handle: vi.fn() } }))

const { registerPluginMarketplaceHandlers } = await import('./plugin-marketplaces')

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: the handlers under test read only the members these stubs define.
function stub<T>(value: unknown): T {
  return value as T
}

describe('marketplace listings', () => {
  it('never start a refresh of a catalog source: only the explicit refresh does', async () => {
    const handlers = new Map<string, IpcHandleListener>()
    const refreshSource = vi.fn(async () => ({}))
    const refreshAll = vi.fn(async () => [])
    registerPluginMarketplaceHandlers(
      stub({}),
      stub({
        marketplace: {
          listSources: async () => [{ id: 'official', marketplace: null }],
          listPlugins: async () => [],
          refreshSource,
          refreshAll
        },
        installer: {}
      }),
      () => stub({ pluginSystemEnabled: true }),
      async () => {},
      { handle: (channel, listener) => void handlers.set(channel, listener) }
    )
    const call = (channel: string, ...args: unknown[]): unknown =>
      handlers.get(channel)?.(stub({}), ...args)

    await call('plugins:listMarketplaces')
    await call('plugins:listMarketplaces', { waitForRefresh: true })
    await call('plugins:listMarketplacePlugins')
    await call('plugins:listMarketplacePlugins', { waitForRefresh: true })
    expect(refreshSource).not.toHaveBeenCalled()
    expect(refreshAll).not.toHaveBeenCalled()

    await call('plugins:refreshMarketplaces', {})
    expect(refreshAll).toHaveBeenCalledTimes(1)
  })
})
