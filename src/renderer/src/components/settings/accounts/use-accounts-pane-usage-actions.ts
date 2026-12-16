import type { ComponentProps } from 'react'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { getProviderAccountsOwnerKey } from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import type { CodexResetConfirmation } from '../../status-bar/accounts/CodexResetCredits'
import { matchesSettingsSearch } from '../search/settings-search'
import { getAccountsClaudeSearchEntries } from './accounts-claude-search'
import { getAccountsCodexSearchEntries } from './accounts-search'
import type { AccountsPaneSectionModel, AccountsPaneUsageActions } from './accounts-pane-types'
import { useAccountsPaneResetActions } from './use-accounts-pane-reset-actions'
import type { useAccountsPaneRoster } from './use-accounts-pane-roster'

type RosterState = ReturnType<typeof useAccountsPaneRoster>

export function useAccountsPaneUsageActions(
  model: AccountsPaneSectionModel,
  context: {
    wslHostDistro: string | null
    roster: RosterState
  }
): {
  usageActions: AccountsPaneUsageActions
  resetDialogProps: ComponentProps<typeof CodexResetConfirmation>
} {
  const { wslHostDistro, roster } = context
  const claudeSectionShown = matchesSettingsSearch(
    model.searchQuery,
    getAccountsClaudeSearchEntries()
  )
  const codexSectionShown = matchesSettingsSearch(
    model.searchQuery,
    getAccountsCodexSearchEntries()
  )
  const accountOwnerKey = getProviderAccountsOwnerKey(model.accountOwner)
  const scopeEnvironmentId = runtimeTargetEnvironmentId(model.accountOwner)
  const { accountRuntime } = model
  const refreshScopeKey = `${accountOwnerKey}:${accountRuntime.runtime}:${accountRuntime.wslDistro?.toLowerCase() ?? ''}`

  const { claudeReset, codexReset, resetDialogProps } = useAccountsPaneResetActions(model, {
    scopeEnvironmentId,
    refreshScopeKey,
    wslHostDistro,
    claudeSectionShown,
    codexSectionShown,
    roster
  })

  return {
    usageActions: {
      claudeReset,
      codexReset
    },
    resetDialogProps
  }
}
