// A bot automation run's result: when its turn ends, its last message goes to the bot's Chat or nowhere.
import type { AgentMessageSource } from '../../shared/agent-session/journal/agent-session-message-source'
import type {
  Automation,
  AutomationBotTarget
} from '../../shared/automations/automation-definition'
import type { AutomationRun } from '../../shared/automations/history/automation-run'
import type { Bot } from '../../shared/bot-types'
import { missedItsThread, type AutomationLaunch } from '../automations/launch/automation-launch'
import type { BotRunResults } from '../automations/bot-automation-launch'
import type { OrcaRuntimeService } from '../runtime/orca-runtime'
import {
  alertBotCouldNotStart,
  BOT_COULD_NOT_FINISH_COPY,
  notifyBotCouldNotFinish,
  runtimeBotOwnerNotice,
  type BotOwnerNoticeDeps
} from './bot-could-not-finish'
import { chatThatTookIt } from './bot-automation-sessions'
import { botSessionAgent } from './bot-preamble'
import { requireStructuredHost, runtimeBotChats } from './bot-chat-session'
import { getStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'
import { runtimeBotRunNotStarted, showBotRunNotStarted } from './bot-run-not-started'
import { isQuietBotResult, quietBotResultText } from '../../shared/bot-quiet-result'
import { structuredAgentSessionRefusalLine } from '../../shared/agent-session/requests/structured-agent-session-turn-failure'
import { tuiAgentDisplayName } from '../../shared/agent-launch/catalog/tui-agent-display-names'
import { ANSWERED_TOGETHER_NOTICE } from '../../shared/automations/history/automation-run-answered-together'
import * as resultNote from './bot-run-result-note'
import type { BotHomeOf } from '../../shared/bots/bot-home-of'
import { automationHome } from './bot-conversation-acts-for'
import { writeStructuredAgentSessionOrcaNote } from '../native-chat/agent-session-wire/structured-agent-session-orca-note'
import {
  botTurnStartFailureFlags,
  watchBotTurnEnds,
  type BotRunUnavailable,
  type BotTurnEnd
} from './bot-run-turn-watch'

export type BotRunCompletion = Awaited<NonNullable<AutomationLaunch['completion']>>

export type BotRunDeliveryDependencies = BotOwnerNoticeDeps &
  resultNote.BotRunNoteDependencies & {
    sendToChat(bot: Bot, home: BotHomeOf, text: string, from: AgentMessageSource): Promise<unknown>
    /** An Orca note in the run's own conversation, where its result shows. */
    noteToRun(sessionId: string, noteId: string, text: string): Promise<unknown>
    /** Live provider of the run's session; absent falls back to `bot.agent`. */
    sessionProvider?: (sessionId: string) => string | undefined
  }

export type BotRunResult = {
  automation: Pick<Automation, 'id' | 'name' | 'dtstart' | 'bot'>
  run: Pick<AutomationRun, 'id' | 'trigger'>
  bot: Bot
  target: Pick<AutomationBotTarget, 'runsIn' | 'resultsTo' | 'letBotReact'>
  /** The conversation the run went to. */
  sessionId: string
  ended: BotTurnEnd
}

const COPY = {
  failed: (outcome: string) => `The bot's turn ended without finishing (${outcome}).`,
  emptyResult: "The bot's turn ended with no message to deliver.",
  chatResult: (automation: string, message: string) => `Result of "${automation}":\n\n${message}`,
  notPosted:
    "This automation's result goes to a thread, channel or issue, which this build can't reach, so it stayed in this run's conversation.",
  chatFailed: "The result couldn't be sent to the bot's Chat.",
  notInThread:
    "Orca Cloud didn't link this event to a thread, so the result stayed in this run's conversation.",
  backgroundTimedOut:
    'Background work did not finish within 30 minutes, so this run finished with its latest update.',
  unavailable: {
    removed:
      "This run's message was removed from the Chat before it was sent, so no result was sent.",
    edited: "This run's message was edited in the Chat before it was sent, so no result was sent.",
    shared: ANSWERED_TOGETHER_NOTICE,
    unattributed:
      "Orca couldn't tell which reply in the Chat was this run's, so no result was sent.",
    unread: "Orca couldn't read how this run's turn ended, so no result was sent."
  } satisfies Record<BotRunUnavailable, string>
}

/** Delivers a finished run's result and says how the run ended. */
export async function deliverBotRunResult(
  deps: BotRunDeliveryDependencies,
  result: BotRunResult
): Promise<BotRunCompletion> {
  const { automation, bot, target, ended } = result
  // result_unavailable: never another turn's answer in its place.
  if ('unavailable' in ended && ended.unavailable === 'shared') {
    // Its prompt was handled in that turn; only its own result post is skipped.
    return { status: 'completed', outputSnapshot: null, error: COPY.unavailable.shared }
  }
  if ('unavailable' in ended) {
    return { status: 'dispatch_failed', error: COPY.unavailable[ended.unavailable] }
  }
  if (ended.outcome !== 'success') {
    notifyBotCouldNotFinish(
      deps,
      bot,
      automation,
      {
        title: BOT_COULD_NOT_FINISH_COPY.title(bot.name),
        body: BOT_COULD_NOT_FINISH_COPY.turnEnded(automation.name),
        phone: false
      },
      result.sessionId
    )
    const error = COPY.failed(ended.outcome)
    await resultNote.leave(deps, result, 'couldNotFinish', ended.message.trim() || error)
    const agent = botSessionAgent(bot.agent, deps.sessionProvider?.(result.sessionId))
    const why =
      ended.error ??
      structuredAgentSessionRefusalLine(ended.refusal, tuiAgentDisplayName(agent) ?? undefined)
    return { status: 'dispatch_failed', error: why ?? error, ...botTurnStartFailureFlags(ended) }
  }
  const raw = ended.message.trim()
  const quiet = isQuietBotResult(raw)
  const message = quiet ? '' : quietBotResultText(raw)
  const outputSnapshot = message
    ? { format: 'plain_text' as const, content: message, capturedAt: Date.now(), truncated: false }
    : null
  const completed: BotRunCompletion = {
    status: 'completed',
    outputSnapshot
  }
  const failNotDelivered = async (
    error: string,
    options?: { skipNote?: boolean }
  ): Promise<BotRunCompletion> => {
    notifyBotCouldNotFinish(
      deps,
      bot,
      automation,
      {
        title: BOT_COULD_NOT_FINISH_COPY.title(bot.name),
        body: BOT_COULD_NOT_FINISH_COPY.notDelivered(automation.name)
      },
      result.sessionId
    )
    if (!options?.skipNote) {
      await resultNote.leave(deps, result, 'couldNotFinish', error)
    }
    return { status: 'dispatch_failed', outputSnapshot, error }
  }
  if (ended.backgroundTimedOut) {
    return failNotDelivered(COPY.backgroundTimedOut)
  }
  if (quiet) {
    return completed
  }
  const { resultsTo } = target
  if (missedItsThread(automation, result.run, resultsTo)) {
    return failNotDelivered(COPY.notInThread)
  }
  // A run with nowhere to post or already running in the Chat needs no delivery.
  if (resultsTo === 'none' || (resultsTo === 'chat' && target.runsIn === 'chat')) {
    return completed
  }
  if (!message) {
    return failNotDelivered(COPY.emptyResult)
  }
  if (resultNote.takesNote(target)) {
    const noted = await resultNote.leave(deps, result, 'finished', message)
    return noted.error ? failNotDelivered(noted.error, { skipNote: true }) : completed
  }
  if (resultsTo === 'chat') {
    try {
      await deps.sendToChat(
        bot,
        deps.homeOf(bot, automation.bot),
        COPY.chatResult(automation.name, message),
        resultNote.runSender(result.sessionId, automation.name)
      )
      return completed
    } catch (error) {
      console.warn('[bots] could not send a run result to the Chat', error)
      return failNotDelivered(COPY.chatFailed)
    }
  }
  // A thread, channel or issue saved by an earlier Orca: its value stays, the result stays in the run.
  await deps
    .noteToRun(result.sessionId, `result-not-posted:${result.run.id}`, COPY.notPosted)
    .catch((noteError: unknown) =>
      console.warn('[bots] could not note an unposted result in its run', noteError)
    )
  return completed
}

export function runtimeBotRunResults(runtime: OrcaRuntimeService): BotRunResults {
  const chats = runtimeBotChats(runtime)
  return {
    watch: async () =>
      watchBotTurnEnds(await requireStructuredHost(runtime), { waitForBackgroundWork: true }),
    couldNotStart: (bot, automation, notStarted) => {
      alertBotCouldNotStart(runtimeBotOwnerNotice(runtime), bot, automation)
      if (notStarted) {
        void showBotRunNotStarted(
          runtimeBotRunNotStarted(runtime, chats),
          bot,
          automationHome(runtime, bot, automation.bot),
          notStarted.destination,
          notStarted.card
        )
      }
    },
    deliver: (result) =>
      deliverBotRunResult(
        {
          sendToChat: async (bot, home, text, from) =>
            chatThatTookIt(await chats.sendToChat(bot.id, home, text, from)),
          noteToChat: resultNote.runtimeNoteToChat(runtime, chats),
          homeOf: (bot, target) => automationHome(runtime, bot, target),
          noteToRun: async (sessionId, noteId, text) =>
            writeStructuredAgentSessionOrcaNote(
              await requireStructuredHost(runtime),
              sessionId,
              noteId,
              { kind: 'status', text }
            ),
          sessionProvider: (id) =>
            getStructuredAgentSessionHost()?.deps.store.getConversation(id)?.provider,
          ...runtimeBotOwnerNotice(runtime)
        },
        result
      )
  }
}
