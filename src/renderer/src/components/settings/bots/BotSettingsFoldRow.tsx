import React, { useId, useState } from 'react'
import { ChevronDown, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type BotSettingsRowFix = {
  label: string
  onClick: () => void
  disabled?: boolean
  opensRow?: boolean
}

export type BotSettingsRowStatus = { label: string; tone: 'attention' | 'neutral' }

const STATUS_DOT_CLASSES: Record<BotSettingsRowStatus['tone'], string> = {
  attention: 'size-1.5 shrink-0 rounded-full bg-status-warning',
  neutral: 'size-1.5 shrink-0 rounded-full bg-muted-foreground'
}

export function BotSettingsRowStatusLabel(props: {
  label: string
  tone: BotSettingsRowStatus['tone']
  checking: boolean
}): React.JSX.Element {
  if (props.checking) {
    return <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" />
  }
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
      <span className={STATUS_DOT_CLASSES[props.tone]} aria-hidden />
      {props.label}
    </span>
  )
}

/** A Tools or Skills row: icon, name, description and a status or one fix, folding open in place. */
export function BotSettingsFoldRow(props: {
  icon: React.ReactNode
  logo?: React.ReactNode
  name: string
  description: React.ReactNode
  status: BotSettingsRowStatus | null
  checking?: boolean
  fix?: BotSettingsRowFix | null
  notice?: React.ReactNode
  trailing?: React.ReactNode
  defaultOpen?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  const [open, setOpen] = useState(props.defaultOpen ?? false)
  const panelId = useId()
  const { fix } = props
  return (
    <div data-state={open ? 'open' : 'closed'} className="group">
      <div className="group/header relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40">
        {props.logo ?? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
            {props.icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className="flex max-w-full min-w-0 text-left text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
          >
            {props.name}
          </button>
          <p className="truncate text-xs text-muted-foreground">{props.description}</p>
        </div>
        {props.notice}
        {fix ? (
          <span className="relative shrink-0">
            <Button
              variant="link"
              size="xs"
              disabled={fix.disabled}
              onClick={() => {
                if (fix.opensRow) {
                  setOpen(true)
                }
                fix.onClick()
              }}
            >
              {fix.label}
            </Button>
          </span>
        ) : props.status || props.checking ? (
          <BotSettingsRowStatusLabel
            label={props.status?.label ?? ''}
            tone={props.status?.tone ?? 'neutral'}
            checking={props.checking === true}
          />
        ) : null}
        {props.trailing}
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </div>
      <div id={panelId} hidden={!open} className="pr-4 pb-4 pl-15">
        {props.children}
      </div>
    </div>
  )
}
