// @vitest-environment happy-dom

// The stand-in a paired path mounts for a page another desktop hosts: a paired server's page keeps the
// generic notice with its reopen.
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAppStore } from '@/store/index'
import { ClientHostedBrowserUnavailableNotice } from './client-hosted-browser-unavailable-notice'

beforeEach(() => {
  // This desktop's browser host; the pages below are hosted by another one.
  vi.stubGlobal('api', { browser: { readClientHostId: () => 'owner-desktop' } })
  useAppStore.setState(useAppStore.getInitialState(), true)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const notice = (worktreeId: string, runtimeEnvironmentId: string) =>
  render(
    <ClientHostedBrowserUnavailableNotice
      browserPageId="page-1"
      runtimeEnvironmentId={runtimeEnvironmentId}
      worktreeId={worktreeId}
      reopenUrl="https://github.com/"
      placementHostClientId="mate-laptop"
    />
  ).container.textContent

it('keeps the paired-server notice and its reopen for the owner’s own workspace', () => {
  const text = notice('folder:home-1', 'server-1')
  expect(text).toContain('This tab runs on your server')
  expect(text).toContain('Open it there to keep going.')
  expect(text).toContain('Open on server')
})
