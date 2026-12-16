import {
  isWebhookTrigger,
  type AutomationEventTrigger
} from '../../../../shared/automation-event-triggers'
import type { Automation } from '../../../../shared/automations/automation-definition'
import type { Bot } from '../../../../shared/bot-types'

export const WEBHOOKS_UNAVAILABLE =
  'Webhook triggers need a hosted connector, which this build does not have.'

/** This build makes no webhooks: no bot hears one, and a rule that names one is refused, never saved to sit silent. */
export const localOnlyAutomationWebhooks = {
  hearing: (bot: Bot) => ({ ...bot, webhooks: false, cloudSignedOut: false }),
  save: async <T>(
    owner: { botId: string; current?: Automation } | null,
    next: AutomationEventTrigger[] | undefined,
    write: (on: AutomationEventTrigger[] | undefined, newId?: string) => Promise<T>
  ): Promise<T> => {
    if (owner && next?.some(isWebhookTrigger)) {
      throw new Error(WEBHOOKS_UNAVAILABLE)
    }
    return await write(next)
  }
}
