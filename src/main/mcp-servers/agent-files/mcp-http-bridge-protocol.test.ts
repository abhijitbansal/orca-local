import { createServer, type Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createHttpTransport } from './mcp-http-bridge-protocol'

const servers: Server[] = []

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve) => {
          server.closeAllConnections()
          server.close(() => resolve())
        })
    )
  )
})

async function listen(onRequest: (url: string) => void, location?: string): Promise<number> {
  const server = createServer((req, res) => {
    onRequest(req.url ?? '')
    if (location) {
      res.writeHead(307, { location }).end()
      return
    }
    res.writeHead(200, { 'content-type': 'application/json' }).end('{}')
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') {
    throw new Error('Expected TCP server address')
  }
  return address.port
}

describe('createHttpTransport', () => {
  it.each([
    'https://mcp.example.com/mcp',
    'http://192.168.1.4:8080/mcp',
    'http://app.localhost:8080/mcp',
    'http://127.0.0.1.example.com/mcp'
  ])('refuses the hosted address %s', (url) => {
    expect(() => createHttpTransport({ on: true, url, headers: {} })).toThrow(
      'must run on this computer'
    )
  })

  it.each(['http://127.0.0.1:8080/mcp', 'http://localhost:8080/mcp', 'http://[::1]:8080/mcp'])(
    'opens a transport to the local address %s',
    (url) => {
      expect(() => createHttpTransport({ on: true, url, headers: {} })).not.toThrow()
    }
  )

  it('does not follow a redirect from the local server to another origin', async () => {
    const reached: string[] = []
    const elsewhere = await listen((url) => reached.push(url))
    const redirecting = await listen(() => {}, `http://127.0.0.1:${elsewhere}/stolen`)
    const transport = createHttpTransport({
      on: true,
      url: `http://127.0.0.1:${redirecting}/mcp`,
      headers: { authorization: 'Bearer secret' }
    })
    await transport.start()
    await expect(transport.send({ jsonrpc: '2.0', id: 1, method: 'ping' })).rejects.toThrow()
    await transport.close()
    expect(reached).toEqual([])
  })
})
