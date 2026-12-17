// A hosted MCP server is an HTTP address that is not on this computer. This build opens no such
// connection from Orca's own process (I1): an agent that reads the address itself still connects,
// but `orca mcp connect`, which Orca runs, never bridges one.
import type { BotToolServer } from '../bot-tools'
import { isLoopbackEndpoint } from '../network/loopback-address'

export function isHostedMcpAddress(url: string): boolean {
  return !isLoopbackEndpoint(url)
}

export function isHostedMcpServer(server: BotToolServer): boolean {
  return 'url' in server && isHostedMcpAddress(server.url)
}
