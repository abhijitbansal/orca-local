// The computer New bot makes a bot on: this one. An offer saved from another computer shows blocked, never as this one.
import { useMemo } from 'react'
import { translate } from '@/i18n/i18n'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { getRendererAppPlatform } from '@/app-shell/platform/renderer-app-platform'
import { translateLocalExecutionHostLabel } from '@/runtime/hosts/display/execution-host-label'
import {
  LOCAL_EXECUTION_HOST_ID,
  getLocalExecutionHostLabel,
  type ExecutionHostId
} from '../../../../shared/execution-host/execution-host'

/** `unsupported`: a computer this build can't make a bot on. */
export type BotCreateHostBlock = 'unsupported'

export type BotCreateHost = {
  hostId: ExecutionHostId
  label: string
  /** Why a bot can't be made there; absent when it can. */
  blocked?: BotCreateHostBlock
  /** Its OS, once known. */
  platform?: NodeJS.Platform | null
}

/** Why a bot can't go on `host`, naming it. */
export function botCreateHostBlockedHint(
  host: BotCreateHost,
  t: Translate = translate
): string | null {
  if (host.blocked === 'unsupported') {
    return t('bots.new.hostUnsupported', '{{host}} isn’t supported in this build', {
      host: host.label
    })
  }
  return null
}

export type BotCreateHostChoice = {
  host: BotCreateHost
}

/** Where a new bot goes: this computer, or the computer an offer names, blocked, since this build can't use it. */
export function useBotCreateHost(
  initialHostId?: ExecutionHostId,
  offerHost?: BotCreateHost
): BotCreateHostChoice {
  const t = useTranslate()
  const hostId = initialHostId ?? LOCAL_EXECUTION_HOST_ID
  const host = useMemo((): BotCreateHost => {
    if (hostId === LOCAL_EXECUTION_HOST_ID) {
      return {
        hostId,
        label: translateLocalExecutionHostLabel(getLocalExecutionHostLabel(), t),
        platform: getRendererAppPlatform()
      }
    }
    return { hostId, label: offerHost?.label ?? hostId, blocked: 'unsupported' }
  }, [hostId, offerHost?.label, t])
  return { host }
}
