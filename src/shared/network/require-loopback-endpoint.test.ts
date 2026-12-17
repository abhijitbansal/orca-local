import { describe, expect, it } from 'vitest'
import { requireLoopbackEndpoint } from './require-loopback-endpoint'

describe('requireLoopbackEndpoint', () => {
  it.each(['http://127.0.0.1:4096', 'ws://localhost:3100/ws', 'http://[::1]:80/x'])(
    'returns the local endpoint %s',
    (endpoint) => {
      expect(requireLoopbackEndpoint(endpoint, 'OpenCode')).toBe(endpoint)
    }
  )

  it.each([
    'https://example.com',
    'http://192.168.1.4:4096',
    'http://0.0.0.0:4096',
    'http://127.0.0.1.example.com',
    'http://app.localhost:4096',
    'http://evil.localhost',
    'http://127.0.0.1@example.com',
    'not a url'
  ])('refuses %s', (endpoint) => {
    expect(() => requireLoopbackEndpoint(endpoint, 'OpenCode')).toThrow(
      'OpenCode must run on this computer'
    )
  })
})
