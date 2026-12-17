// The URL tools a bot has: the ones Add to <bot> lists (BOT_MCP_APPS) and the ones added by URL.
import type { BotOwnTool, BotToolProblem } from '../../../../../shared/bot-tools'
import { BOT_MCP_APPS, type BotMcpApp } from '../../../../../shared/bots/bot-mcp-apps'
import { isBotUrlTool } from '../../../../../shared/bots/bot-tool-labels'
import type { BotToolsView } from '../bot-tool-checks'

/** One remote tool as an app: `app` when it is one Add to <bot> lists, else added by URL. */
export type BotToolApp = {
  tool: BotOwnTool
  app: BotMcpApp | null
  /** What the host's check says is wrong, for the bot's current agent; undefined: all is well. */
  problem: BotToolProblem | undefined
}

const NO_APPS: BotToolApp[] = []

/** Command tools stay in Tools; a URL server is an app. */
export function isBotAppTool(tool: Pick<BotOwnTool, 'detail' | 'remote'>): boolean {
  return isBotUrlTool(tool)
}

export function botToolApps(view: BotToolsView): BotToolApp[] {
  if (view.status !== 'ready' || !('own' in view.tools)) {
    return NO_APPS
  }
  const { problems } = view
  return view.tools.own.filter(isBotAppTool).map((tool) => ({
    tool,
    app: BOT_MCP_APPS.find((app) => app.id === tool.name) ?? null,
    problem: problems[tool.name]
  }))
}
