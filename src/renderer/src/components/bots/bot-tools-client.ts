// A bot's tools, read and changed on this computer.
import { callBotRpc, type BotRef } from '@/lib/bot-hosts'
import { RuntimeRpcCallError } from '@/runtime/rpc/calls/runtime-rpc-result'
import { botErrorMessage, botFailureMessage } from './bot-presentation'
import { changed } from './bot-tools-revision'
import type {
  BotOwnTool,
  BotTools,
  BotToolInput,
  BotToolDetails,
  BotToolContext
} from '../../../../shared/bot-tools'
import { isMcpServerTypedFailureCode } from '../../../../shared/mcp-servers/mcp-servers'

/** The host's own words for a refused tool change (a taken name, a wrong address), else the generic line. */
export function botToolErrorMessage(error: unknown): string {
  const coded = botFailureMessage(error)
  if (coded) {
    return coded
  }
  return error instanceof RuntimeRpcCallError &&
    (error.code === 'runtime_error' || isMcpServerTypedFailureCode(error.code)) &&
    error.message
    ? error.message
    : botErrorMessage(error)
}

export async function addBotTool(bot: BotRef, source: string, name?: string): Promise<BotOwnTool> {
  const { tool } = await callBotRpc<{ tool: BotOwnTool }>(bot, 'bots.tools.add', {
    botId: bot.id,
    source,
    ...(name ? { name } : {})
  })
  changed()
  return tool
}

export function readBotToolContext(bot: BotRef): Promise<BotToolContext> {
  return callBotRpc(bot, 'bots.tools.context', { botId: bot.id })
}
export function readBotToolDetails(bot: BotRef, name: string): Promise<BotToolDetails> {
  return callBotRpc(bot, 'bots.tools.details', { botId: bot.id, name })
}
export async function saveBotTool(
  bot: BotRef,
  config: BotToolInput,
  edit?: { name: string; version: string }
): Promise<BotOwnTool> {
  const { tool } = await callBotRpc<{ tool: BotOwnTool }>(
    bot,
    edit ? 'bots.tools.update' : 'bots.tools.add',
    { botId: bot.id, config, ...edit }
  )
  changed()
  return tool
}

export async function removeBotTool(bot: BotRef, name: string): Promise<void> {
  await callBotRpc(bot, 'bots.tools.remove', { botId: bot.id, name })
  changed()
}

/** The bot's own tools as the host has them now, past any cached read. */
export async function readBotOwnTools(bot: BotRef): Promise<readonly BotOwnTool[]> {
  const tools = await callBotRpc<BotTools>(bot, 'bots.tools.list', { botId: bot.id })
  return 'own' in tools ? tools.own : []
}
