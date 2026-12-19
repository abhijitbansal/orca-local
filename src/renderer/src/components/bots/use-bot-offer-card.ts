import { useMemo } from 'react'
import { toast } from 'sonner'
import { createBot, openBotHomeTabById } from '@/lib/bot-catalog'
import type { Bot } from '../../../../shared/bot-types'
import { botHostHas } from '@/lib/bot-host-status'
import { BOTS_TEMPLATES_RUNTIME_CAPABILITY } from '../../../../shared/bot-runtime-capabilities'
import {
  proposalCreateParams,
  type botCreateOfferState,
  type BotCreateOfferRecord
} from '../../../../shared/bots/bot-proposal'
import { LOCAL_EXECUTION_HOST_ID } from '../../../../shared/execution-host/execution-host'
import type { BotCreateParams } from '../../../../shared/rpc-contract/bots-params'
import {
  botOfferDestinationUnsupportedError,
  isBotOfferDestinationThisComputer,
  thisComputerOfferRoute,
  type BotOfferRoute
} from './bot-offer-acceptance'
import { botErrorMessage } from './bot-presentation'
import { NEW_BOT_PERMISSION } from './use-bot-agent-setup'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { BotOfferDialogAcceptance } from './use-bot-offer-host-choice'

type OfferState = ReturnType<typeof botCreateOfferState>

/** A bot's offer card: where it is accepted, and accepting it. Only this computer can accept. */
export function useBotOfferCard({
  offer,
  proposer,
  bots,
  legacyState,
  teammate = false,
  setEditing,
  creating: [creating, setCreating, isCreating]
}: {
  offer: BotCreateOfferRecord
  proposer: Bot
  bots: readonly Bot[]
  legacyState: OfferState
  teammate?: boolean
  setEditing: (editing: boolean) => void
  creating: [boolean, (creating: boolean) => void, () => boolean]
}) {
  const explicit = offer.proposal.destination
  const ownInstallationId = useAppStoreKey('ownLineageInstallationId')
  const elsewhere = Boolean(
    explicit && !isBotOfferDestinationThisComputer(explicit, ownInstallationId)
  )
  const { botId, offerId } = offer
  const fromOffer = useMemo(() => ({ botId, offerId }), [botId, offerId])
  // A named destination other than this installation cannot be reached in this build.
  const destinationUnsupported = !teammate && elsewhere
  const blockedHint = destinationUnsupported ? botOfferDestinationUnsupportedError().message : null
  const state = legacyState
  const createdRef =
    state.kind === 'created' ? { hostId: proposer.hostId, id: state.botId } : undefined

  const runCreate = (work: () => Promise<Bot | null>): Promise<Bot | null> => {
    if (isCreating()) {
      return Promise.resolve(null)
    }
    setCreating(true)
    return work().finally(() => setCreating(false))
  }
  const submit = (target: BotOfferRoute | undefined, params: BotCreateParams) =>
    runCreate(async () => {
      if (elsewhere || (target && target.hostId !== proposer.hostId)) {
        throw botOfferDestinationUnsupportedError()
      }
      return createBot(proposer.hostId, { ...params, fromOffer })
    })
  const openCreated = async (): Promise<void> => {
    if (createdRef) {
      await openBotHomeTabById(createdRef)
    }
  }
  const agent = offer.proposal.agent ?? (explicit ? proposer.agent : undefined)
  const createAgent = offer.proposal.agent ?? proposer.agent
  const options = {
    templatePackages: botHostHas(proposer.hostId, BOTS_TEMPLATES_RUNTIME_CAPABILITY)
  }
  const toastError = (error: unknown) => toast.error(botErrorMessage(error))
  const dialog: BotOfferDialogAcceptance = {
    sourceHostId: proposer.hostId,
    initial:
      proposer.hostId === LOCAL_EXECUTION_HOST_ID
        ? thisComputerOfferRoute()
        : { hostId: proposer.hostId, label: proposer.name },
    routes: [thisComputerOfferRoute()],
    busy: creating,
    submit
  }
  return {
    state,
    created: createdRef
      ? bots.find((bot) => bot.id === createdRef.id && bot.hostId === createdRef.hostId)
      : undefined,
    hostLabel: explicit?.label,
    blockedHint,
    canOpen: !teammate && Boolean(createdRef),
    worktrees: offer.proposal.worktrees,
    agent,
    checkHostId: proposer.hostId,
    asked:
      !teammate && !blockedHint && /^(open|nameTaken)$/.test(state.kind) ? (agent ?? null) : null,
    edit: () => {
      if (!isCreating()) {
        setEditing(true)
      }
    },
    accept: () =>
      submit(undefined, {
        ...proposalCreateParams(offer.proposal, createAgent, options),
        permissionMode: NEW_BOT_PERMISSION
      }),
    createBlocked: teammate || destinationUnsupported,
    openCreated: () => void openCreated().catch(toastError),
    dialog
  }
}
