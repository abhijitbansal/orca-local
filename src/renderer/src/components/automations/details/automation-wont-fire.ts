import { translate } from '@/i18n/i18n'
import type { Automation } from '../../../../../shared/automations/automation-definition'
import { AUTOMATION_RUN_FAILURE_COPY } from '../../../../../shared/automations/history/automation-run-failure-copy'
import { hasAutomationSchedule } from '../../../../../shared/automation-event-triggers'

/** An automation that cannot run in this build: a saved event trigger (connector, Google or
 *  webhook) never fires, and say whether the schedule still runs it; a legacy automation whose
 *  host the profile load could not tell waits until the user saves a target. */
export function automationWontFire(
  automation: Pick<Automation, 'dtstart' | 'hostNeedsChoosing'> & { on?: readonly unknown[] }
): { label: string } | null {
  if (automation.hostNeedsChoosing) {
    return {
      label: translate(
        'automations.runFailures.hostNeedsChoosingLocal',
        AUTOMATION_RUN_FAILURE_COPY.hostNeedsChoosing
      )
    }
  }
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
