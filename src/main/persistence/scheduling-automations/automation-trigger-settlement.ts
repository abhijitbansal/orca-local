import { assertAutomationEventTriggers } from '../../../shared/automation-event-triggers'
import type { Automation } from '../../../shared/automations/automation-definition'

/** An update replaces the whole trigger set, so an empty one removes it before the rules are checked. */
export function settleAutomationTriggers(automation: Automation): void {
  if (!automation.on?.length) {
    delete automation.on
  }
  assertAutomationEventTriggers(automation)
}
