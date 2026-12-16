// MCP skill discovery asks each of a chat's MCP servers, from Orca's own process, which skills it
// offers. This build makes no such request: a chat's commands are the ones its agent reports, and a
// typed MCP skill goes to the agent as written. The user's own MCP servers still run for the agent.
import type {
  AgentSessionMcpOperation,
  AgentSessionMcpResult
} from '../../../../shared/agent-session/options/protocol/agent-session-mcp'
import { manageClaudeMcp } from '../lifecycle/claude-structured-mcp'
import type { ClaudeSession } from '../claude-structured-session-state'

export const claudeSessionCommands = (session: ClaudeSession | undefined) =>
  session?.commands.commands

export async function refreshClaudeMcpSkills(_session: ClaudeSession | undefined): Promise<void> {}

export function manageClaudeMcpWithSkills(
  sessions: ReadonlyMap<string, ClaudeSession>,
  sessionId: string,
  operation: AgentSessionMcpOperation
): Promise<AgentSessionMcpResult> {
  return manageClaudeMcp(sessions, sessionId, operation)
}

export async function withClaudeMcpSkill(
  _session: ClaudeSession,
  content: readonly unknown[],
  _signal?: AbortSignal
): Promise<{ content: unknown[]; clientComposed: boolean }> {
  return { content: [...content], clientComposed: false }
}
