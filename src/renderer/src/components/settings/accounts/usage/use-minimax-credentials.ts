import { useEffect, useState } from 'react'
import type { MiniMaxCredentialsStatus } from '../../../../../../shared/agent-accounts/usage-credentials/minimax-credentials-status'
import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { callMiniMaxCredentials } from '@/runtime/provider-accounts/usage/runtime-usage-credentials-client'
import { createMiniMaxCredentialActions } from './accounts-pane-minimax-actions'
import {
  usageCredentialAccessAfterError,
  type UsageCredentialAccess
} from './usage-credential-host'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'

export type MiniMaxCredentialsModel = ReturnType<typeof useMiniMaxCredentials>

/** Key by owner so switching credential hosts resets the status. */
export function useMiniMaxCredentials(owner: RuntimeClientTarget) {
  const t = useTranslate()
  const recordFeatureInteraction = appStoreActions.recordFeatureInteraction
  const [status, setStatus] = useState<MiniMaxCredentialsStatus | null>(null)
  const [access, setAccess] = useState<UsageCredentialAccess>(
    owner.kind === 'local' ? 'ready' : 'checking'
  )
  const [miniMaxCredentialBusy, setMiniMaxCredentialBusy] = useState(false)

  const ownerEnvironmentId = owner.kind === 'environment' ? owner.environmentId : null
  useEffect(() => {
    let current = true
    const target: RuntimeClientTarget = ownerEnvironmentId
      ? { kind: 'environment', environmentId: ownerEnvironmentId }
      : { kind: 'local' }
    void callMiniMaxCredentials(target, 'getStatus').then(
      (next) => {
        if (current) {
          setStatus(next)
          setAccess('ready')
        }
      },
      (error: unknown) => {
        console.error('Failed to load MiniMax credential status:', error)
        if (current) {
          // Local storage stays writable even when its status read fails.
          setAccess(ownerEnvironmentId ? usageCredentialAccessAfterError(error) : 'ready')
        }
      }
    )
    return () => {
      current = false
    }
  }, [ownerEnvironmentId])

  const actions = createMiniMaxCredentialActions(
    {
      owner,
      setStatus,
      setAccess,
      setMiniMaxCredentialBusy,
      recordFeatureInteraction
    },
    t
  )

  return {
    access,
    // Only write to a host that answered; never substitute local storage.
    editable: access === 'ready',
    miniMaxConfigured: status?.cookieConfigured === true,
    miniMaxApiKeyConfigured: status?.apiKeyConfigured === true,
    miniMaxCredentialBusy,
    ...actions
  }
}
