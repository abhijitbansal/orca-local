// What making a bot from a built-in template uses of the runtime: its bots, the bot home on disk, and
// the normal automation create for each schedule, turned off.
import { botsRootFolder, localBotHomeFilesystem } from '../../../bots/bot-home'
import type { BotTemplateCreateDeps } from '../../../bots/bot-template-create'
import type { OrcaRuntimeService } from '../../orca-runtime'

export function botTemplateCreateDeps(runtime: OrcaRuntimeService): BotTemplateCreateDeps {
  return {
    bots: runtime.bots,
    filesystem: localBotHomeFilesystem,
    botsRoot: () => botsRootFolder(),
    createPausedSchedule: async (bot, schedule) => {
      await runtime.createAutomation({
        name: schedule.name,
        prompt: schedule.prompt,
        agentId: bot.agent,
        bot: { botId: bot.id, runsIn: 'new', resultsTo: 'chat' },
        rrule: schedule.rrule,
        dtstart: Date.now(),
        ...(schedule.timezone ? { timezone: schedule.timezone, timezoneExplicit: true } : {}),
        enabled: false
      })
    }
  }
}
