import type { BotGroupMessage } from '../../shared/bots/bot-group'
import { sliceAtCodeUnitLimit } from '../../shared/text/surrogate-safe-text-slice'
import type { BotGroupRuntime } from './bot-group-runtime'

// Local-only: every room member lives on this computer, so no answer arrives from another one. Upstream's
// entry points stay, so the room code that calls them is unchanged.

/** A room page's answer text, so a page of long answers stays far under the reply limit. */
const PAGE_ANSWER_BUDGET = 1_000_000
const PAGE_ANSWER_MAX = 16_000

/** Members' mailed answers are shortened to the page's budget, newest posts first; the whole answer
 *  stays in mail. */
export function presentPageAnswers(messages: readonly BotGroupMessage[]): BotGroupMessage[] {
  let budget = PAGE_ANSWER_BUDGET
  const take = (text: string) => {
    const kept = sliceAtCodeUnitLimit(text, Math.min(PAGE_ANSWER_MAX, budget))
    budget -= kept.length
    return kept
  }
  const shown = new Map<string, BotGroupMessage>()
  for (const message of messages.toReversed()) {
    const turns = message.turns.some((turn) => turn.answer)
      ? message.turns.map((turn) => (turn.answer ? { ...turn, answer: take(turn.answer) } : turn))
      : message.turns
    shown.set(message.id, { ...message, turns })
  }
  return messages.map((message) => shown.get(message.id) ?? message)
}

export function collectRemoteAnswers(
  _groups: BotGroupRuntime,
  messages: readonly BotGroupMessage[]
): BotGroupMessage[] {
  return [...messages]
}

export function settleStoredRoomMail(_groups: BotGroupRuntime): void {}
