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

  it.each([
    'https://localhost.evil.example',
    'http://127.0.0.1.evil.example',
    'http://127.0.0.1@evil.example',
    'http://localhost:3000@evil.example',
    'https://*.example.com',
    'https:',
    '*',
    "'self'",
    'data:',
    'ftp://localhost',
    'javascript://localhost/%0aalert(1)'
  ])('keeps nothing from %s', (domain) => {
    expect(
      loopbackOnlyMcpAppCsp({ connectDomains: [domain], resourceDomains: [domain] })
    ).toBeUndefined()
  })

  it('emits scheme and host only, so trailing text cannot add a directive', () => {
    expect(
      loopbackOnlyMcpAppCsp({
        connectDomains: ['http://localhost:3000/x; script-src *', 'ws://*.localhost:9000/'],
        resourceDomains: ['http://127.0.0.1;script-src', 'http://127.0.0.1:1 https://evil.example']
      })
    ).toEqual({ connectDomains: ['http://localhost:3000', 'ws://*.localhost:9000'] })
  })

  it('returns no policy for none', () => {
    expect(loopbackOnlyMcpAppCsp(undefined)).toBeUndefined()
  })
})
