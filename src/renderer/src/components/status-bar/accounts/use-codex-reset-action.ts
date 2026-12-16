import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { isCodexUsageSignInRequired } from '../../../../../shared/agent-accounts/codex/codex-auth-errors'
import type { ProviderAccountsSnapshot } from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import { useTranslate } from '@/i18n/use-translate'
import { getCodexResetProjection } from './codex-switcher-projection'

/** Codex reset credits cannot be spent in this build: the spend is a provider call, so no reset is ever offered. */
export function useCodexResetAction(
  codex: ProviderRateLimits,
  _hostEnvironmentId: string | null,
  _hostSnapshot: ProviderAccountsSnapshot | null,
  _menuOpen: boolean,
  _enabled = true
) {
  const t = useTranslate()
  const resetBlocked =
    codex.status === 'fetching' || (codex.status === 'error' && isCodexUsageSignInRequired(codex))
  return {
    ...getCodexResetProjection(codex, false, t),
    confirmedResetAccountId: null,
    handleConfirmReset: async (): Promise<void> => {},
    handleResetMenuSelect: (): void => {},
    isRedeemingReset: false,
    resetBlocked,
    resetConfirmOpen: false,
    resetFailed: false,
    setResetConfirmOpen: (_open: boolean): void => {},
    setSkipFutureResetConfirm: (_skip: boolean): void => {},
    skipFutureResetConfirm: false
  }
}
