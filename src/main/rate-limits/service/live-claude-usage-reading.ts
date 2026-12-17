import type { ClaudeStatusLineRateLimits } from '../../../shared/agent-usage/rate-limits/claude-statusline-rate-limits'
import type {
  ProviderRateLimits,
  UsageReadingAccount
} from '../../../shared/agent-usage/rate-limits/rate-limit-types'
import { mapClaudeUsageWindow } from '../providers/claude/claude-usage-window'
import { LIVE_CLAUDE_INGEST_DEDUPE_MS, isSameUsageWindow } from './service-types'

/** The reading a statusline post produces, or null when it carries nothing new. */
export function liveClaudeUsageReading(
  event: ClaudeStatusLineRateLimits,
  previous: ProviderRateLimits | null,
  auth: { provenance: string; readingAccount?: UsageReadingAccount }
): ProviderRateLimits | null {
  const freshSession = mapClaudeUsageWindow(event.fiveHour ?? undefined, 300)
  const freshWeekly = mapClaudeUsageWindow(event.sevenDay ?? undefined, 10080)
  if (!freshSession && !freshWeekly) {
    return null
  }
  // Why: statusline payloads can carry a single window; an absent one means "no update", not "cleared".
  const session = freshSession ?? previous?.session ?? null
  const weekly = freshWeekly ?? previous?.weekly ?? null
  if (
    previous?.status === 'ok' &&
    previous.usageMetadata?.source === 'live-session' &&
    Date.now() - previous.updatedAt < LIVE_CLAUDE_INGEST_DEDUPE_MS &&
    isSameUsageWindow(previous.session, session) &&
    isSameUsageWindow(previous.weekly, weekly)
  ) {
    return null
  }
  return {
    provider: 'claude',
    session,
    weekly,
    fableWeekly: previous?.fableWeekly ?? null,
    updatedAt: Date.now(),
    error: null,
    status: 'ok',
    usageMetadata: {
      source: 'live-session',
      lastSuccessfulSource: 'live-session',
      credentialSource: previous?.usageMetadata?.credentialSource,
      retryAtMs: previous?.usageMetadata?.retryAtMs,
      authProvenance: auth.provenance,
      ...(auth.readingAccount ? { readingAccount: auth.readingAccount } : {})
    }
  }
}
