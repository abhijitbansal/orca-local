import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { Automation } from '../../../../../shared/automations/automation-definition'
import { automationWontFire } from './automation-wont-fire'
import { AttentionDot } from '@/components/bots/AttentionDot'

type WontFireProps = { automation: Pick<Automation, 'on' | 'dtstart' | 'hostNeedsChoosing'> }

/** A list row's dot beside the name, its reason in a tooltip. */
export function AutomationWontFireMark({ automation }: WontFireProps): React.JSX.Element | null {
  const wontFire = automationWontFire(automation)
  if (!wontFire) {
    return null
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={wontFire.label}
          className="ml-1 flex size-4 shrink-0 items-center justify-center"
        >
          <AttentionDot />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4}>
        {wontFire.label}
      </TooltipContent>
    </Tooltip>
  )
}

/** The detail's quiet line under the title. */
export function AutomationWontFireNote({ automation }: WontFireProps): React.JSX.Element | null {
  const wontFire = automationWontFire(automation)
  if (!wontFire) {
    return null
  }
  return (
    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
      <AttentionDot />
      <span className="min-w-0 truncate">{wontFire.label}</span>
    </p>
  )
}
