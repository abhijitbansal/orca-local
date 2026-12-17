import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { focusAutomationListFallback } from '../listing/use-automation-list-focus-recovery'
import type { ExternalAutomationUncheckedSummary } from './external-automation-unchecked-hosts'

function uncheckedHostsTitle(summary: ExternalAutomationUncheckedSummary): string {
  const [only] = summary.hosts
  if (summary.hosts.length === 1) {
    return [summary.text, ...only.reasons].join('\n')
  }
  return [
    summary.text,
    ...summary.hosts.map((host) =>
      host.reasons.length > 0 ? `${host.label}: ${host.reasons.join('; ')}` : host.label
    )
  ].join('\n')
}

/**
 * Kept quiet on purpose: a failed probe is a fact to note, not an alert. Stays mounted while no host is unchecked so
 * focus lands on a control that still exists.
 */
export function ExternalAutomationUncheckedHostsLine({
  summary,
  onRetry,
  focusFallbackRef
}: {
  summary: ExternalAutomationUncheckedSummary | null
  onRetry: () => void
  /** Takes focus when the line is gone. */
  focusFallbackRef: React.RefObject<HTMLElement | null>
}): React.JSX.Element | null {
  const t = useTranslate()
  const focusWithinRef = useRef(false)
  const hidden = summary === null
  useEffect(() => {
    // Focus inside a control that just unmounted would otherwise fall to the body.
    if (!focusWithinRef.current || !hidden) {
      return
    }
    focusWithinRef.current = false
    if (!document.activeElement || document.activeElement === document.body) {
      focusAutomationListFallback(focusFallbackRef.current)
    }
  }, [hidden, focusFallbackRef])

  if (!summary) {
    return null
  }
  return (
    <div
      className="mb-1 flex h-7 min-w-0 items-center gap-2 text-xs text-muted-foreground"
      data-external-managers="unchecked"
      onFocus={() => {
        focusWithinRef.current = true
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          focusWithinRef.current = false
        }
      }}
    >
      <span className="min-w-0 truncate" title={uncheckedHostsTitle(summary)}>
        {summary.text}
      </span>
      <Button
        type="button"
        variant="link-quiet"
        size="inlineText"
        className="shrink-0"
        onClick={onRetry}
      >
        {t('auto.components.automations.externalScope.retryUncheckedHosts', 'Retry')}
      </Button>
    </div>
  )
}
