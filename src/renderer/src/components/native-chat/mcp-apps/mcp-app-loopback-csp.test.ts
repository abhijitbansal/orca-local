import { describe, expect, it } from 'vitest'
import { loopbackOnlyMcpAppCsp } from './mcp-app-loopback-csp'

describe('loopbackOnlyMcpAppCsp', () => {
  it('drops every remote origin an app declares and keeps loopback ones', () => {
    expect(
      loopbackOnlyMcpAppCsp({
        connectDomains: ['https://api.example.com', 'http://localhost:3000', 'wss://*.example.com'],
        resourceDomains: ['https://cdn.jsdelivr.net', 'http://127.0.0.1:8080'],
        baseUriDomains: ['https://example.com']
      })
    ).toEqual({
      connectDomains: ['http://localhost:3000'],
      resourceDomains: ['http://127.0.0.1:8080']
    })
  })

  it('returns no policy when nothing declared is local', () => {
    expect(
      loopbackOnlyMcpAppCsp({
        resourceDomains: ['https://localhost.evil.example', 'https://*.example.com']
      })
    ).toBeUndefined()
    expect(loopbackOnlyMcpAppCsp(undefined)).toBeUndefined()
  })
})
