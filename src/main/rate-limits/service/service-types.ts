import type {
  ProviderRateLimits,
  UsageReadingAccount
} from '../../../shared/agent-usage/rate-limits/rate-limit-types'
import type { ClaudeRuntimeAuthPreparation } from '../../claude-accounts/runtime-auth/runtime-auth-types'
import type { ClaudeAccountSelectionTarget } from '../../claude-accounts/selection/runtime-selection'
import { claudeConfigFolderKey } from '../../../shared/agent-accounts/claude/claude-pane-account-folder'

export type {
  ClaudeAccountSelectionTarget,
  NormalizedClaudeAccountSelectionTarget
} from '../../claude-accounts/selection/runtime-selection'
export { normalizeClaudeAccountSelectionTarget } from '../../claude-accounts/selection/runtime-selection'
export type {
  CodexAccountSelectionTarget,
  NormalizedCodexAccountSelectionTarget
} from '../../../shared/agent-accounts/codex/codex-selection-lane'
export { normalizeCodexAccountSelectionTarget } from '../../../shared/agent-accounts/codex/codex-selection-lane'

export type InactiveCodexHome =
  | { kind: 'ready'; managedHomePath: string; backendUsageOnly?: boolean }
  | { kind: 'skip' }

export type InactiveCodexAccountInfo = {
  id: string
  /** Absent when the saved account cannot name its runtime slot, e.g. a WSL account without a distro. */
  readingAccount?: UsageReadingAccount
  /** May be async: a WSL home is checked before a preview reads it. */
  resolveHome: () => InactiveCodexHome | Promise<InactiveCodexHome>
}

export type ClaudeAuthPreparationResolver = (
  target?: ClaudeAccountSelectionTarget
) => Promise<ClaudeRuntimeAuthPreparation>

/** A reading older than this no longer decides an account switch. */
export const STALE_THRESHOLD_MS = 30 * 60 * 1000
// Deduplicate identical per-turn live posts to avoid renderer push floods.
export const LIVE_CLAUDE_INGEST_DEDUPE_MS = 30 * 1000

export type InternalRateLimitState = {
  claude: ProviderRateLimits | null
  codex: ProviderRateLimits | null
  gemini: ProviderRateLimits | null
  opencodeGo: ProviderRateLimits | null
  kimi: ProviderRateLimits | null
  minimax: ProviderRateLimits | null
  grok: ProviderRateLimits | null
  antigravity: ProviderRateLimits | null
  cursor: ProviderRateLimits | null
  copilot: ProviderRateLimits | null
  zcode: ProviderRateLimits | null
  muse: ProviderRateLimits | null
  deepseek: ProviderRateLimits | null
}

export function normalizeClaudeConfigDir(dir: string | null | undefined): string | null {
  const trimmed = dir?.trim()
  if (!trimmed) {
    return null
  }
  return claudeConfigFolderKey(trimmed) || null
}

export function isSameUsageWindow(
  a: ProviderRateLimits['session'],
  b: ProviderRateLimits['session']
): boolean {
  if (!a || !b) {
    return a === b
  }
  return a.usedPercent === b.usedPercent && a.resetsAt === b.resetsAt
}
