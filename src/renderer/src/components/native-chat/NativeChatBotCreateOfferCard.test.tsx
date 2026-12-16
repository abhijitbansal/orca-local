// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useAppStore } from '@/store'
import type { Bot } from '../../../../shared/bot-types'
import {
  withBotOfferAnswer,
  type BotOfferAnswer,
  type BotOfferAnswerUpdate
} from '../../../../shared/bots/bot-offer-answers'
import type { BotCreateOfferRecord } from '../../../../shared/bots/bot-proposal'
import {
  NativeChatBotKickoffContext,
  type NativeChatBotKickoffView
} from './native-chat-bot-kickoff-view'
import '../bots/NewBotDialog'
import { NativeChatBotCreateOfferCard } from './NativeChatBotCreateOfferCard'

const catalog = vi.hoisted(() => {
  type CatalogBot = {
    hostId: string
    id: string
    name: string
    agent: string
    offerAnswers?: BotOfferAnswer[]
    shareViewer?: Bot['shareViewer']
  }
  const listeners = new Set<() => void>()
  const notify = () => {
    for (const listener of listeners) {
      listener()
    }
  }
  const state: {
    source: CatalogBot
    localCollision: CatalogBot
    open: ReturnType<typeof vi.fn<(_ref: unknown, _options?: unknown) => Promise<boolean>>>
    refresh: ReturnType<typeof vi.fn<() => Promise<undefined>>>
    updates: BotOfferAnswerUpdate[]
    subscribe: (listener: () => void) => () => void
    setSource: (next: CatalogBot) => void
    notify: () => void
  } = {
    source: { hostId: 'local', id: 'source', name: 'Atlas', agent: 'claude' },
    localCollision: {
      hostId: 'local',
      id: 'created',
      name: 'Ledger',
      agent: 'claude'
    },
    open: vi.fn(async (_ref: unknown, _options?: unknown) => true),
    refresh: vi.fn(async () => undefined),
    updates: [],
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setSource: (next: CatalogBot) => {
      state.source = next
      notify()
    },
    notify
  }
  return state
})
vi.mock('@/lib/bot-catalog', () => ({
  useBots: () => {
    const source = useSyncExternalStore(catalog.subscribe, () => catalog.source)
    return [source, catalog.localCollision]
  },
  useCardBot: () => {
    const bot = useSyncExternalStore(catalog.subscribe, () => catalog.source)
    return { bot, ref: { hostId: bot.hostId, id: bot.id } }
  },
  useHostBots: () => [],
  readHostBots: (hostId: string) =>
    hostId === 'runtime:studio' ? [{ ...catalog.localCollision, hostId }] : [],
  refreshBotHost: catalog.refresh,
  openBotHomeTabById: catalog.open,
  openBotHomeTab: catalog.open,
  updateBot: async (_ref: unknown, updates: { offerAnswer?: BotOfferAnswerUpdate }) => {
    if (updates.offerAnswer) {
      catalog.updates.push(updates.offerAnswer)
      catalog.setSource({
        ...catalog.source,
        offerAnswers: withBotOfferAnswer(catalog.source.offerAnswers, updates.offerAnswer)
      })
    }
    return catalog.source
  }
}))

const installationId = 'a2222222-b222-4222-8222-222222222222'
const key = { botId: 'source', offerId: 'offer' }
const offer: BotCreateOfferRecord = {
  ...key,
  offeredAt: 1,
  proposal: { name: 'Ledger', purpose: 'Reconcile the fixtures.', agent: 'claude' }
}
const namedDestinationOffer: BotCreateOfferRecord = {
  ...offer,
  proposal: {
    ...offer.proposal,
    destination: { version: 1, installationId, label: 'Studio server' }
  }
}
const originalApi: unknown = window.api
const originalStore = useAppStore.getState()
let calls: { host: string; method: string; params: unknown }[]

beforeEach(() => {
  calls = []
  const answer = async (host: string, { method, params }: { method: string; params?: unknown }) => {
    calls.push({ host, method, params })
    let result: unknown
    switch (`${host}:${method}`) {
      case 'local:bots.offer.answer':
        result = { sent: true }
        break
      default:
        throw new Error(`Unexpected call ${host}:${method}`)
    }
    return { id: method, ok: true, result, _meta: { runtimeId: 'local' } }
  }
  Reflect.set(window, 'api', {
    runtime: { call: (request: { method: string; params: unknown }) => answer('local', request) }
  })
})

afterEach(() => {
  cleanup()
  Reflect.set(window, 'api', originalApi)
  useAppStore.setState(originalStore)
  catalog.open.mockClear()
  catalog.updates.length = 0
  catalog.setSource({ hostId: 'local', id: 'source', name: 'Atlas', agent: 'claude' })
})

function kickoffContext(sessionId: string): NativeChatBotKickoffView {
  return {
    live: false,
    bot: null,
    sessionId,
    firstScreen: null,
    firstKickoffId: null,
    send: async () => true,
    sendBlockedReason: () => undefined
  }
}

function card(input?: BotCreateOfferRecord | string) {
  const record = typeof input === 'object' ? input : offer
  const sessionId = typeof input === 'string' ? input : undefined
  const content = (
    <TooltipProvider>
      <NativeChatBotCreateOfferCard offer={record} messageId="card" fallback="A bot offer" />
    </TooltipProvider>
  )
  const kickoff = sessionId ? kickoffContext(sessionId) : null
  return render(
    kickoff ? (
      <NativeChatBotKickoffContext.Provider value={kickoff}>
        {content}
      </NativeChatBotKickoffContext.Provider>
    ) : (
      content
    )
  )
}

it('keeps the full purpose readable on a local offer without any details', () => {
  const purpose = 'Reconciles expenses against receipts and reviews mismatches at month end.'
  const { container } = card({ ...offer, proposal: { name: 'Finch', purpose } })
  expect(screen.getByText(purpose)).toBeTruthy()
  expect(screen.queryByText(/^Runs on/)).toBeNull()
  expect(container.querySelector('[aria-expanded], dl')).toBeNull()
})

it('only shows a detailed offer’s facts while Details is expanded', async () => {
  const user = userEvent.setup()
  const watches = 'Receipts in the Finance inbox'
  card({ ...offer, proposal: { ...offer.proposal, watches } })
  const details = screen.getByRole('button', { name: 'Details of Ledger' })
  expect(details.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByText(watches)).toBeNull()
  await user.click(details)
  expect(details.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByText(watches)).toBeTruthy()
  await user.click(details)
  expect(details.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByText(watches)).toBeNull()
})

it('refuses an offer that names another computer before any write', () => {
  card(namedDestinationOffer)
  const create = screen.getByRole<HTMLButtonElement>('button', { name: 'Create bot' })
  expect(create.disabled).toBe(true)
  expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
  fireEvent.click(create)
  expect(
    calls.some(({ method }) => method.startsWith('bots.create') || method.startsWith('bots.offer.'))
  ).toBe(false)
})

it('shows a teammate only Not now, hides create actions, and records their decline', async () => {
  catalog.setSource({
    hostId: 'local',
    id: 'source',
    name: 'Atlas',
    agent: 'claude',
    shareViewer: { accountId: 'acct-mate', ownerName: 'Sam', teammates: [] }
  })
  card('mate-home')

  const decline = screen.getByRole('button', { name: 'Not now' })
  expect(screen.queryByRole('button', { name: 'Create bot' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Rename' })).toBeNull()
  expect(calls.some(({ method }) => method === 'bots.agentChoices')).toBe(false)

  fireEvent.click(decline)

  await waitFor(() => expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull())
  expect(catalog.updates).toEqual([{ cardId: 'card', dismissed: true, claim: true }])
  expect(calls.filter(({ method }) => method === 'bots.offer.answer')).toEqual([
    {
      host: 'local',
      method: 'bots.offer.answer',
      params: { botId: 'source', sessionId: 'mate-home', text: 'Dismiss' }
    }
  ])
})
