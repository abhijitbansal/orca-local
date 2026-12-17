// RPC-side close guard enforcement for bot item writes (`done`, `cancel`, `set --status done|canceled`).
// Local-only build: no hosted pull request state exists to hold a close open, so only the owner and
// force-argument rules remain.
import { assertBotItemCloseForceArgs } from '../../../bots/bot-items-input'
import type { BotItemRecord } from '../../../bots/bot-items-schema'
import { assertBotItemOwnerWrite } from '../../../bots/bot-items-tables'
import type { RpcContext } from '../core'
import type { BotItemWriter } from './bots-items-caller'

export async function checkBotItemCloseGuard(args: {
  context: RpcContext
  writer: BotItemWriter
  item: BotItemRecord
  to: 'done' | 'canceled'
  note?: string
  reason?: string
  force?: boolean
}): Promise<{ checkedLinks?: string[] }> {
  const { context, writer, item, to, note, reason, force } = args
  context.signal?.throwIfAborted()
  assertBotItemOwnerWrite(item, writer.actor, to)
  assertBotItemCloseForceArgs({ to, note, reason, force })
  return {}
}
