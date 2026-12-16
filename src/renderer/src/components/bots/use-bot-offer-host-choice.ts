import { createBot } from '@/lib/bot-catalog'
import type { Bot } from '../../../../shared/bot-types'
import type { BotProposal } from '../../../../shared/bots/bot-proposal'
import {
  LOCAL_EXECUTION_HOST_ID,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'
import type { BotCreateParams } from '../../../../shared/rpc-contract/bots-params'
import { useBotCreateHost } from './bot-create-hosts'
import { openRemoteOfferBot, type BotOfferRoute } from './bot-offer-acceptance'

/** New bot opened from an offer card: the computers that can accept it, and the card's accept. */
export type BotOfferDialogAcceptance = {
  sourceHostId: ExecutionHostId
  initial: BotOfferRoute
  explicit: boolean
  routes: readonly BotOfferRoute[]
  busy: boolean
  submit: (route: BotOfferRoute | undefined, params: BotCreateParams) => Promise<Bot | null>
}

export function useBotOfferHostChoice(
  offerHostId: ExecutionHostId | undefined,
  offer: BotOfferDialogAcceptance | undefined,
  proposal: Pick<BotProposal, 'worktrees'> | undefined
) {
  const initial = offer?.initial
  const raw = useBotCreateHost(
    initial?.hostId ?? offerHostId,
    initial ? { hostId: initial.hostId, label: initial.label } : undefined
  )
  const routeOf = (hostId: ExecutionHostId) =>
    offer?.routes.find((route) => route.hostId === hostId)
  const route = routeOf(raw.host.hostId)
  const here = raw.host.hostId === (offer?.sourceHostId ?? offerHostId ?? LOCAL_EXECUTION_HOST_ID)
  const worktrees = proposal?.worktrees
  const omitted = offer && !here ? worktrees : undefined
  return {
    hostChoice: raw,
    busy: offer?.busy ?? false,
    here,
    omitted,
    worktrees: omitted ? undefined : worktrees,
    create: (hostId: ExecutionHostId, params: BotCreateParams): Promise<Bot | null> =>
      offer ? offer.submit(route, params) : createBot(hostId, params),
    reveal: (bot: Bot) =>
      offer && !here && route ? () => openRemoteOfferBot(route, bot) : undefined
  }
}
