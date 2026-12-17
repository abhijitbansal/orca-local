// `orca bot tools`: a bot's own tools (MCP servers) beside the ones it gets from its owner's agent.
import type { BotOwnTool, BotToolProblem, BotTools } from '../../shared/bot-tools'
import type { CommandHandler, HandlerContext } from '../dispatch/dispatch'
import {
  getPresentNonBlankStringFlag,
  getPresentStringFlag,
  getRequiredStringFlag
} from '../arguments/flags'
import { printResult } from '../output/command-result-output'
import { callerChat } from '../automations/automation-caller-chat'
import { callBots, findBot } from './bot'

const AGENT_NAMES: Readonly<Record<string, string>> = { claude: 'Claude Code', codex: 'Codex' }

async function target(context: Pick<HandlerContext, 'flags' | 'client'>) {
  const selector = getPresentStringFlag(context.flags, 'bot')
  return {
    ...callerChat(),
    ...(selector ? { botId: (await findBot(context.client, selector)).id } : {})
  }
}

const problemText = (problem: BotToolProblem): string =>
  problem.kind === 'sign-in'
    ? 'needs a browser sign-in, which this build does not support'
    : problem.kind === 'unconfirmed'
      ? 'native connection not confirmed'
      : `won't start${problem.detail ? `: ${problem.detail}` : ''}`

export function formatBotTools(
  tools: BotTools,
  problems: Readonly<Record<string, BotToolProblem>> = {}
): string {
  const own = tools.own.map((tool: BotOwnTool) => {
    const problem = problems[tool.name]
    return `${tool.name}  ${tool.detail}${problem ? `  (${problemText(problem)})` : ''}`
  })
  // Only Claude Code's and Codex's own config is read for the tools a bot inherits.
  const agent = AGENT_NAMES[tools.agent]
  return [
    ...(own.length > 0 ? own : ['No tools of its own yet.']),
    ...(agent
      ? [
          `${tools.inherited.length} more from your ${agent}${
            tools.inherited.length > 0
              ? `: ${tools.inherited.map((tool) => tool.name).join(', ')}`
              : ''
          }`
        ]
      : []),
    // Undefined is an older host that doesn't report the switch.
    ...(tools.hostMcpServers === false
      ? [
          "Your MCP servers: off. Host MCP servers reach this bot only when it's on (Bot settings › Tools)."
        ]
      : [])
  ].join('\n')
}

export const BOT_TOOLS_HANDLERS: Record<string, CommandHandler> = {
  'bot tools': async ({ flags, client, json }) => {
    const params = await target({ flags, client })
    const listed = await callBots<BotTools>(client, 'bots.tools.list', params)
    const { result: checked } = await callBots<{ problems: Record<string, BotToolProblem> }>(
      client,
      'bots.tools.problems',
      params
    )
    printResult(
      { ...listed, result: { ...listed.result, problems: checked.problems } },
      json,
      (value) => formatBotTools(value, value.problems)
    )
  },
  'bot tools add': async ({ flags, client, json }) => {
    const name = getPresentNonBlankStringFlag(flags, 'name')
    const result = await callBots<{ tool: BotOwnTool }>(client, 'bots.tools.add', {
      ...(await target({ flags, client })),
      source: getRequiredStringFlag(flags, 'source'),
      ...(name ? { name } : {})
    })
    printResult(result, json, ({ tool }) => `Added ${tool.name}.`)
  },
  'bot tools rm': async ({ flags, client, json }) => {
    const result = await callBots<{ removed: string }>(client, 'bots.tools.remove', {
      ...(await target({ flags, client })),
      name: getRequiredStringFlag(flags, 'name')
    })
    printResult(result, json, ({ removed }) => `Removed ${removed}.`)
  }
}
