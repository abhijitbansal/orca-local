import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { getClaudeResetOffers } from '../../../../../shared/agent-usage/rate-limits/claude-reset-grants'
import { getUsageWindowSections } from '../../../../../shared/agent-usage/display/usage-provider-windows'
import { isCodexUsageSignInRequired } from '../../../../../shared/agent-accounts/codex/codex-auth-errors'

export function hasExhaustedUsageWindow(p: ProviderRateLimits): boolean {
  return getUsageWindowSections(p).some(
    (section) => section.window !== null && Math.round(section.window.usedPercent) >= 100
  )
}

/** True when a row can offer a provider's reset action (derived, nothing stored). */
export function canOfferReset(
  p: ProviderRateLimits,
  options: { canRedeemReset: boolean; isSelectedAccount?: boolean }
): boolean {
  if (options.isSelectedAccount === false || !options.canRedeemReset) {
    return false
  }
  if (p.provider === 'codex') {
    return (
      !(p.status === 'error' && isCodexUsageSignInRequired(p)) &&
      (p.rateLimitResetCredits?.availableCount ?? 0) > 0 &&
      hasExhaustedUsageWindow(p)
    )
  }
  if (p.provider === 'claude') {
    return p.status !== 'unavailable' && getClaudeResetOffers(p).length > 0
  }
  return false
}
