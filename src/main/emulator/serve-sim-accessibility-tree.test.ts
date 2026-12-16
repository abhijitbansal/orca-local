import { afterEach, expect, it, vi } from 'vitest'
import { requestServeSimAccessibilityTree } from './serve-sim-accessibility-tree'

afterEach(() => vi.unstubAllGlobals())

it('caps a failed AX body without splitting an emoji in its error', async () => {
  vi.stubGlobal('fetch', async () => new Response(`${'a'.repeat(511)}😀rest`, { status: 500 }))
  await expect(requestServeSimAccessibilityTree('http://127.0.0.1:9/ax')).rejects.toThrow(
    `serve-sim AX request failed (500): ${'a'.repeat(511)}.`
  )
})
