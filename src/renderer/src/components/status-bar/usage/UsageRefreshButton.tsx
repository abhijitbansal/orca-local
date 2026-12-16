import React from 'react'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'

export function stopRowKeyDown(enabled: boolean): React.KeyboardEventHandler | undefined {
  return enabled
    ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.stopPropagation()
        }
      }
    : undefined
}

export function RowActionGuard({
  enabled,
  children,
  onPointerDown,
  onPointerUp,
  onClick,
  ...props
}: React.ComponentProps<'span'> & { enabled: boolean }): React.JSX.Element {
  const wrap =
    <E extends React.SyntheticEvent>(fn?: (e: E) => void, prevent = false) =>
    (e: E) => {
      if (enabled) {
        if (prevent) {
          e.preventDefault()
        }
        e.stopPropagation()
      }
      fn?.(e)
    }
  return (
    <span
      {...props}
      className="inline-flex shrink-0"
      onPointerDown={wrap(onPointerDown)}
      onPointerUp={wrap(onPointerUp)}
      onClick={wrap(onClick, true)}
    >
      {children}
    </span>
  )
}

export function UsageRefreshButton({
  providerName,
  isRefreshing,
  onRefresh,
  stopRowEvents = false
}: {
  providerName: string
  isRefreshing: boolean
  onRefresh: () => void
  stopRowEvents?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const label = t(
    'auto.components.status.bar.UsageRosterPanel.refreshProvider',
    'Refresh {{provider}} usage',
    { provider: providerName }
  )
  const tooltip = isRefreshing
    ? t('auto.components.status.bar.UsageRosterPanel.refreshing', 'Refreshing…')
    : label
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <RowActionGuard enabled={stopRowEvents}>
          <Button
            type="button"
            variant="ghost-muted"
            size="icon-xs"
            className="size-5"
            disabled={isRefreshing}
            aria-label={label}
            onKeyDown={stopRowKeyDown(stopRowEvents)}
            onClick={(event) => {
              if (stopRowEvents) {
                event.preventDefault()
                event.stopPropagation()
              }
              onRefresh()
            }}
          >
            <RefreshCw
              className={cn('size-3', isRefreshing && 'animate-spin motion-reduce:animate-none')}
            />
          </Button>
        </RowActionGuard>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}
