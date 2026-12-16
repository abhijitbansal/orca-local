// A new bot's first run, from the rules its Chat's turns carry to the turn end that stops them.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import type { AgentJournalTypedBy } from '../../shared/agent-session/journal/agent-journal-typed-by'
import type { AgentJournalMessageItem } from '../../shared/agent-session/journal/agent-session-journal-types'
import type { Bot } from '../../shared/bot-types'
import { localBotHomeFilesystem } from './bot-home'
import { botFirstRun } from './bot-first-run'
import { BOT_FIRST_RUN_RULES } from './bot-preamble'
import { createBotTurnContext } from './bot-turn-context'

const CHAT = '11111111-1111-4111-8111-111111111111'

let directory = ''

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'orca-bot-first-run-'))
  writeFileSync(join(directory, 'SOUL.md'), '# Bot\n')
  writeFileSync(join(directory, 'MEMORY.md'), '# Memory\n')
})

afterEach(() => {
  rmSync(directory, { recursive: true, force: true })
})

/** Whether the rules still ride the Chat's turn once the reply of one opened by `typedBy` is final.
 *  Its end is never told: a worker it started still holds it. */
async function rulesAfterReplyBy(typedBy: AgentJournalTypedBy | undefined): Promise<boolean> {
  let bot: Pick<Bot, 'firstRun' | 'chatSessionId'> = {
    firstRun: true,
    chatSessionId: CHAT
  }
  const context = createBotTurnContext(
    localBotHomeFilesystem,
    botFirstRun(
      () => bot,
      async () => {
        bot = { ...bot, firstRun: undefined }
      }
    )
  )
  context.launched(
    CHAT,
    'bot-1',
    directory,
    { soul: '# Bot\n', memory: '# Memory\n' },
    true,
    { block: '', name: 'Bot', delivered: true, rebuilt: false, recorded: null },
    false
  )
  const message: AgentJournalMessageItem = {
    kind: 'message',
    role: 'user',
    blocks: [{ type: 'text', text: 'Watch the deploys' }],
    ...(typedBy ? { typedBy } : {})
  }
  expect((await context.plan(CHAT, message, undefined))?.text).toContain(BOT_FIRST_RUN_RULES)
  context.turnReplied?.(CHAT, 'turn-1', async () => ({
    items: [
      { itemId: 'u1', revision: 1, sequence: 1, observedAt: 1, body: message },
      {
        itemId: 't1',
        revision: 1,
        sequence: 2,
        observedAt: 2,
        body: { kind: 'turn', turnId: 'turn-1', state: 'completed', userItemId: 'u1' }
      }
    ],
    openerIds: new Map()
  }))
  const next = await context.plan(CHAT, message, undefined)
  return next?.text?.includes(BOT_FIRST_RUN_RULES) ?? false
}

it('ends once the owner reply is final, with a worker still holding the turn', async () => {
  expect(await rulesAfterReplyBy(undefined)).toBe(false)
})
