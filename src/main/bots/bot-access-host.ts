// Request access asks for this host's bots. This build has no Orca account and no cloud to hold such
// requests, so there are never any waiting: the list is empty and a decision or link finds nothing.
import type { Bot } from '../../shared/bot-types'
import type {
  BotAccessDecision,
  BotAccessRedeemOutcome,
  ConnectorAccessRequest
} from '../../shared/connector-bot-access-contract'
import type { BotSlackResult } from '../../shared/connector-bot-slack-contract'
import type { BotUpdateParams } from '../../shared/rpc-contract/bots-params'

export type BotAccessHostDeps = {
  bots: () => readonly Bot[]
  updateBot: (botId: string, edit: (bot: Bot) => BotUpdateParams['updates']) => Promise<Bot>
}

/** The runtime the desktop window shares. */
export type BotAccessRuntime = {
  bots: {
    list: () => readonly Bot[]
    update: (botId: string, edit: (bot: Bot) => BotUpdateParams['updates']) => Promise<Bot>
  }
}

export function botAccessHost(runtime: BotAccessRuntime): BotAccessHostDeps {
  return {
    bots: () => runtime.bots.list(),
    updateBot: (botId, edit) => runtime.bots.update(botId, edit)
  }
}

/** Why a decision was not saved. */
export const BOT_ACCESS_HOST_ERRORS = {
  /** The request is gone: answered, expired, or never this account's. */
  notWaiting: 'expired',
  /** Its bot is not on this host, or no longer takes requests from that connector and workspace. */
  notThisHost: 'not_this_host',
  /** The bot's list for that connector is full. */
  full: 'full',
  /** The grant was decided but the member was not saved. */
  grantedNotAdded: 'granted_not_added'
} as const

/** No request is ever waiting in this build. */
export async function listHostAccessRequests(
  _deps: BotAccessHostDeps
): Promise<BotSlackResult<ConnectorAccessRequest[]>> {
  return { ok: true, value: [] }
}

/** Nothing waits, so no request can be answered. */
export async function decideHostAccessRequest(
  _deps: BotAccessHostDeps,
  _input: { requestId: string; decision: BotAccessDecision },
  _deviceId: string | null
): Promise<BotSlackResult<undefined>> {
  return { ok: false, error: BOT_ACCESS_HOST_ERRORS.notWaiting }
}

/** An access link names a request in a cloud this build never reaches. */
export async function redeemHostAccessRequest(
  _deps: BotAccessHostDeps,
  _link: { token: string; botId?: string }
): Promise<BotAccessRedeemOutcome> {
  return { kind: 'unsupported' }
}
