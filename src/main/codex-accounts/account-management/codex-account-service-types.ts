import {
  getManagedAccountDisplayName,
  type ManagedAccountDisplayNames
} from '../../../shared/agent-accounts/managed-account-display-names'
import type {
  CodexManagedAccount,
  CodexManagedAccountSummary
} from '../../../shared/agent-accounts/managed-account-types'

export type CodexAccountAddTarget = {
  runtime?: 'host' | 'wsl'
  wslDistro?: string | null
}

export type CodexAccountReauthenticateOptions = {
  /** Local-only: activate after sign-in if this runtime had no selection before login. */
  activateIfSelectionWasEmpty?: boolean
}

export type CodexAccountServiceLifecycle = {
  onHostSystemDefaultSelected?: () => void
}

export type ManagedCodexHomeLocation = {
  managedHomePath: string
  managedHomeRuntime: 'host' | 'wsl'
  wslDistro: string | null
  wslLinuxHomePath: string | null
}

export function toCodexManagedAccountSummary(
  account: CodexManagedAccount,
  names?: ManagedAccountDisplayNames
): CodexManagedAccountSummary {
  const displayName = getManagedAccountDisplayName(names, 'codex', account.id)
  return {
    id: account.id,
    email: account.email,
    ...(displayName ? { displayName } : {}),
    managedHomeRuntime: account.managedHomeRuntime ?? 'host',
    wslDistro: account.wslDistro ?? null,
    providerAccountId: account.providerAccountId ?? null,
    workspaceLabel: account.workspaceLabel ?? null,
    workspaceAccountId: account.workspaceAccountId ?? null,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
    lastAuthenticatedAt: account.lastAuthenticatedAt
  }
}
