import { BotAccessDecide, BotAccessRedeem } from '../../../../shared/rpc-contract/bots-params'
import {
  botAccessHost as accessHost,
  decideHostAccessRequest,
  listHostAccessRequests,
  redeemHostAccessRequest
} from '../../../bots/bot-access-host'
import { defineMethod } from '../core'
import { ownerOnly } from './bots-caller-gates'

// Requests to be let onto a bot's Who can ask list.
export const BOT_ACCESS_METHODS = [
  // Answered as this host's Orca account; any paired client may, behind its own confirm (decision D3).
  defineMethod({
    name: 'bots.access.list',
    permission: 'workspace',
    share: 'not-shared',
    params: null,
    handler: async (_params, { runtime }) =>
      runtime.bots.enabled()
        ? listHostAccessRequests(accessHost(runtime))
        : { ok: true as const, value: [] }
  }),
  defineMethod({
    name: 'bots.access.decide',
    permission: 'workspace',
    share: 'not-shared',
    params: BotAccessDecide,
    handler: async (params, context) => {
      ownerOnly(context, 'Only your owner answers access requests, in Orca.')
      const { runtime, pairedDeviceId } = context
      return decideHostAccessRequest(accessHost(runtime), params, pairedDeviceId ?? null)
    }
  }),
  defineMethod({
    name: 'bots.access.redeem',
    permission: 'workspace',
    share: 'not-shared',
    params: BotAccessRedeem,
    handler: async (params, { runtime }) => {
      runtime.bots.assertEnabled()
      return redeemHostAccessRequest(accessHost(runtime), params)
    }
  })
]
