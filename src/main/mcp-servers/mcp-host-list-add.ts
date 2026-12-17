// Adding servers to a host's MCP server list: a paste of many is one write and one read back.
import { randomUUID } from 'node:crypto'
import { freeBotToolName, type BotToolServer } from '../../shared/bot-tools'
import type { McpServer, McpServerWorkspaces } from '../../shared/mcp-servers/mcp-servers'
import {
  changeHostEntries,
  nameTaken,
  readHostEntries,
  storedViews,
  type HostEntry
} from './mcp-host-list'
import { mcpHostListFolder } from './mcp-host-list-folder'

/**
 * Adds each of `given` atomically in one write, as given: this build never probes an address for a
 * sign-in. A name from a paste that's taken gets a free one (`linear-2`).
 */
export async function addMcpServers(
  given: readonly BotToolServer[],
  {
    nameGiven,
    signal,
    workspaces,
    agentsOff = []
  }: {
    nameGiven: boolean
    signal?: AbortSignal
    workspaces?: McpServerWorkspaces
    agentsOff?: readonly string[]
  },
  folder = mcpHostListFolder()
): Promise<McpServer[]> {
  signal?.throwIfAborted()
  if (nameGiven && given.length > 0) {
    const taken = new Set((await readHostEntries(folder)).entries.map((entry) => entry.server.name))
    for (const server of given) {
      if (taken.has(server.name)) {
        throw nameTaken(server.name)
      }
      taken.add(server.name)
    }
  }
  const ids = given.map(() => randomUUID())
  if (given.length > 0) {
    const extras = {
      ...(workspaces ? { workspaces } : {}),
      ...(agentsOff.length > 0 ? { agentsOff: [...new Set(agentsOff)] } : {})
    }
    await changeHostEntries(folder, (entries) => {
      const taken = new Set(entries.map((entry) => entry.server.name))
      const added = given.map((server, i): HostEntry => {
        if (nameGiven && taken.has(server.name)) {
          throw nameTaken(server.name)
        }
        const name = freeBotToolName(server.name, taken)
        taken.add(name)
        return { server: { ...server, name }, extras: { ...extras, id: ids[i] }, id: ids[i]! }
      })
      return [...entries, ...added]
    })
  }
  return storedViews(folder, ids)
}
