// The agent a new bot runs, in New bot and Import from another app; the bot goes on this computer.
import React, { useId } from 'react'
import { Label } from '@/components/ui/label'
import { useTranslate } from '@/i18n/use-translate'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import { cn } from '@/lib/class-names'
import type { BotAgent } from '../../../../shared/bot-types'
import type { NewTabAgentMenuModel } from '../agent/launch-menu/new-tab-agent-menu-model'
import { COMBOBOX_FIELD_SHELL } from '../new-workspace/type-ahead/type-ahead-combobox-styles'
import {
  BotAgentLaunchPicker,
  type BotAgentChatDefault,
  type BotAgentSetup
} from './BotAgentLaunchPicker'
import { botCreateHostBlockedHint, type BotCreateHost } from './bot-create-hosts'
import type { BotPermissionIntent } from './use-bot-agent-setup'

export function BotNewAgentField({
  host,
  setup,
  model,
  choices,
  onSetupChange,
  keptPermission,
  showSubmitFeedback = false,
  chatDefault,
  agentAsked
}: {
  /** The computer it runs on (`useBotCreateHost`). */
  host: BotCreateHost
  /** The agent, already the first one that computer has, with its model and permissions. */
  setup: BotAgentSetup
  /** The computer's agent menu (`useBotAgentMenu`). */
  model: NewTabAgentMenuModel
  /** The agents that computer has. */
  choices: readonly BotAgent[]
  onSetupChange: (setup: BotAgentSetup, permissionPicked?: boolean) => void
  /** A bot from a link: the owner's permission, kept apart from the agent (`useBotAgentSetup`). */
  keptPermission?: BotPermissionIntent
  showSubmitFeedback?: boolean
  /** Chat default as the Agent menu's first choice (`useBotAgentSetup`). */
  chatDefault?: BotAgentChatDefault
  /** The agent a bot's card asked for, until the owner picks one: kept, or swapped for this
   *  computer's own as it can't run it (`useBotAgentSetup`'s `initial`). */
  agentAsked?: { by: string; agent: BotAgent; on: 'kept' | 'swapped' }
}): React.JSX.Element {
  const t = useTranslate()
  const hostErrorId = useId()
  const agentErrorId = useId()
  const chosen = setup.agent
  const hostHint = botCreateHostBlockedHint(host, t)
  const noAgents = model.state === 'settled' && choices.length === 0
  const agentInvalid = showSubmitFeedback && !host.blocked && noAgents
  const findingAgents = showSubmitFeedback && !host.blocked && model.state === 'loading'
  const agentLabel = t('bots.new.agent', 'Agent')
  return (
    <div className="space-y-2">
      <div className="min-w-0 space-y-1">
        <Label variant="settings">{agentLabel}</Label>
        <div
          role="group"
          tabIndex={-1}
          aria-label={agentLabel}
          aria-invalid={agentInvalid || undefined}
          aria-describedby={agentInvalid ? agentErrorId : undefined}
          className="group/agent rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:aria-invalid:ring-destructive/20 dark:focus-visible:aria-invalid:ring-destructive/40"
        >
          {noAgents ? (
            <div
              className={cn(
                COMBOBOX_FIELD_SHELL,
                'text-sm text-muted-foreground group-aria-invalid/agent:border-destructive'
              )}
            >
              <span className="truncate">{t('bots.new.validation.noAgents', 'No agents')}</span>
            </div>
          ) : (
            <BotAgentLaunchPicker
              key={host.hostId}
              hostId={host.hostId}
              model={model}
              choices={choices.length ? choices : [chosen]}
              value={setup}
              onChange={onSetupChange}
              keptPermission={keptPermission}
              showChatDefaultHint={false}
              chatDefault={chatDefault}
            />
          )}
        </div>
        {hostHint ? (
          <p
            id={hostErrorId}
            role={showSubmitFeedback ? 'alert' : undefined}
            className={cn(
              'text-2xs',
              showSubmitFeedback ? 'text-destructive' : 'text-muted-foreground'
            )}
          >
            {hostHint}
          </p>
        ) : null}
        {agentInvalid ? (
          <p id={agentErrorId} role="alert" className="text-2xs text-destructive">
            {t('bots.new.validation.noAgentsAvailable', 'No agents available')}
          </p>
        ) : null}
        {findingAgents ? (
          <p role="status" className="text-2xs text-muted-foreground">
            {t('bots.new.validation.findingAgents', 'Finding agents…')}
          </p>
        ) : null}
        {agentAsked && !agentInvalid && !findingAgents ? (
          <p
            className={cn(
              'text-2xs',
              agentAsked.on === 'swapped' ? 'text-status-warning-text' : 'text-muted-foreground'
            )}
          >
            {agentAsked.on === 'swapped'
              ? t(
                  'bots.new.agentAskedUnavailable',
                  '{{bot}} asked for {{agent}}, which this computer can’t run.',
                  { bot: agentAsked.by, agent: getAgentLabel(agentAsked.agent) }
                )
              : t('bots.new.agentAsked', '{{bot}} asked for {{agent}}.', {
                  bot: agentAsked.by,
                  agent: getAgentLabel(agentAsked.agent)
                })}
          </p>
        ) : null}
      </div>
    </div>
  )
}
