import type { Dispatch, SetStateAction } from 'react'
import type { FeatureInteractionId } from '../../../../../../shared/feature-education/interactions/feature-interaction-catalog'
import type { MiniMaxCredentialsStatus } from '../../../../../../shared/agent-accounts/usage-credentials/minimax-credentials-status'
import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { toast } from 'sonner'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'
import { displayIpcErrorMessage } from '@/runtime/errors/ipc-error'
import {
  callMiniMaxCredentials,
  UsageCredentialsHostOutdatedError,
  type MiniMaxCredentialAction
} from '@/runtime/provider-accounts/usage/runtime-usage-credentials-client'
import type { UsageCredentialAccess } from './usage-credential-host'

type MiniMaxCredentialActionContext = {
  owner: RuntimeClientTarget
  setStatus: Dispatch<SetStateAction<MiniMaxCredentialsStatus | null>>
  setAccess: Dispatch<SetStateAction<UsageCredentialAccess>>
  setMiniMaxCredentialBusy: Dispatch<SetStateAction<boolean>>
  recordFeatureInteraction: (featureId: FeatureInteractionId) => void
}

export function createMiniMaxCredentialActions(
  context: MiniMaxCredentialActionContext,
  t: Translate = translate
): {
  clearMiniMaxApiKey: () => Promise<void>
  clearMiniMaxCookie: () => Promise<void>
} {
  const { owner, setStatus, setAccess, setMiniMaxCredentialBusy, recordFeatureInteraction } =
    context

  const run = async (action: MiniMaxCredentialAction, failureMessage: string): Promise<void> => {
    setMiniMaxCredentialBusy(true)
    try {
      setStatus(await callMiniMaxCredentials(owner, action))
      recordFeatureInteraction('usage-tracking')
    } catch (error) {
      if (error instanceof UsageCredentialsHostOutdatedError) {
        setAccess('outdated')
      }
      toast.error(failureMessage, {
        description:
          error instanceof Error ? displayIpcErrorMessage(error.message, t) : String(error)
      })
    } finally {
      setMiniMaxCredentialBusy(false)
    }
  }

  const cookieFailure = t(
    'auto.components.settings.AccountsPane.b43e761fe5',
    'MiniMax cookie update failed.'
  )
  const apiKeyFailure = t(
    'auto.components.settings.AccountsPane.apiKeyUpdateFailed',
    'MiniMax API key update failed.'
  )

  return {
    clearMiniMaxCookie: () => run('clearCookie', cookieFailure),
    clearMiniMaxApiKey: () => run('clearApiKey', apiKeyFailure)
  }
}
