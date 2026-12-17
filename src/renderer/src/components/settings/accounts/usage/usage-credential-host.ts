import type { RuntimeClientTarget } from '../../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { UsageCredentialsHostOutdatedError } from '@/runtime/provider-accounts/usage/runtime-usage-credentials-client'

/** The host whose usage poller reads a saved key. */
export type UsageCredentialHost = {
  owner: RuntimeClientTarget
  /** Null for this computer. */
  label: string | null
}

/** `unreachable` is unverifiable, not "no key": the host may well hold one. */
export type UsageCredentialAccess = 'checking' | 'ready' | 'outdated' | 'unreachable'

export function usageCredentialAccessAfterError(error: unknown): 'outdated' | 'unreachable' {
  return error instanceof UsageCredentialsHostOutdatedError ? 'outdated' : 'unreachable'
}
