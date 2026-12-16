import type { AntigravityAccountTarget } from '../../../../../shared/agent-accounts/antigravity/antigravity-account-types'
import type { RateLimitRuntimeTarget } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'

/** The usage service names an unset WSL distro as null; an account target may leave it out. */
export function rateLimitTargetOf(target: AntigravityAccountTarget): RateLimitRuntimeTarget {
  return { runtime: target.runtime, wslDistro: target.wslDistro ?? null }
}
