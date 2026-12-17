// @vitest-environment happy-dom

import { cleanup, render } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { ClientHostedBrowserHostRowPane } from './client-hosted-browser-host-row-pane'

afterEach(cleanup)

const row = {
  browserPageId: 'page-1',
  worktreeId: 'folder:home-1',
  url: 'https://example.com/',
  title: 'Example',
  loading: false,
  browserHostClientId: 'client-1',
  hostDeviceName: 'Priya’s MacBook',
  hostAbsent: false
}

it('says a paired desktop’s page shows there', () => {
  const paired = render(<ClientHostedBrowserHostRowPane row={row} />)
  expect(paired.container.textContent).toBe(
    'Showing on Priya’s MacBook' +
      'This page renders on the paired desktop that opened it.' +
      'https://example.com/'
  )
})
