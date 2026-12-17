import type { RateLimitState } from '../../../shared/agent-usage/rate-limits/rate-limit-types'

export type AccountStreamUsage = { rateLimits: RateLimitState; usageRevision: number }
