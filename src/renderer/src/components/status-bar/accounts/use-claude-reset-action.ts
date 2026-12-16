import { useState } from 'react'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import type {
  ClaudeResetGrantKind,
  ClaudeResetOffer
} from '../../../../../shared/agent-usage/rate-limits/claude-reset-grants'
import type { ProviderAccountsSnapshot } from '@/runtime/provider-accounts/observations/runtime-provider-accounts-client'
import { useTranslate } from '@/i18n/use-translate'
import { formatResetCreditExpiry } from '../usage/provider-usage-panel'

const NO_OFFERS: readonly ClaudeResetOffer[] = []

// A function, not a null constant, so callers keep the offer type instead of a narrowed null.
function noSelectedOffer(): ClaudeResetOffer | null {
  return null
}

/** Claude reset grants cannot be redeemed in this build: the redeem calls go to the provider, so no offer is ever raised. */
export function useClaudeResetAction(
  claude: ProviderRateLimits | null,
  _hostEnvironmentId: string | null,
  _hostSnapshot: ProviderAccountsSnapshot | null,
  _checkHostSupport: boolean,
  _enabled = true
) {
  const t = useTranslate()
  const [, setSelectedKind] = useState<ClaudeResetGrantKind | null>(null)
  const resetCreditCount = claude?.rateLimitResetCredits?.availableCount ?? null
  const resetCreditExpiry =
    resetCreditCount !== null
      ? formatResetCreditExpiry(claude?.rateLimitResetCredits?.nextExpiresAt, resetCreditCount, t)
      : null
  return {
    canRedeemReset: false,
    confirmedAccountId: null,
    handleConfirmReset: async (): Promise<void> => {},
    handleResetMenuSelect: (): void => {},
    isRedeemingReset: false,
    offers: NO_OFFERS,
    resetBlocked: false,
    resetConfirmOpen: false,
    resetCreditCount,
    resetCreditExpiry,
    resetFailed: false,
    selectedOffer: noSelectedOffer(),
    setResetConfirmOpen: (_open: boolean): void => {},
    setSelectedKind,
    setSkipFutureResetConfirm: (_skip: boolean): void => {},
    skipFutureResetConfirm: false
  }
}
