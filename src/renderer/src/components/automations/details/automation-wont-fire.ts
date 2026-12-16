import { translate } from '@/i18n/i18n'
import type { Automation } from '../../../../../shared/automations/automation-definition'
import { hasAutomationSchedule } from '../../../../../shared/automation-event-triggers'

/** A saved event trigger (connector, Google or webhook) never fires in this build: say so, and
 *  say whether the schedule still runs the automation. */
export function automationWontFire(
  automation: Pick<Automation, 'dtstart'> & { on?: readonly unknown[] }
): { label: string } | null {
  if (!automation.on || automation.on.length === 0) {
    return null
  }
  return {
    label: hasAutomationSchedule(automation)
      ? translate(
          'automations.eventsUnsupportedScheduled',
          'Runs on its schedule only: events are not supported in this build'
        )
      : translate(
          'automations.eventsUnsupported',
          'Won’t run: events are not supported in this build'
        )
  }
}
