import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { useNowSnapshot } from '@/lib/window-activity/use-now'
import { normalizeUsagePercentageDisplay } from '../../../../../shared/agent-usage/display/usage-percentage-display'
import type { ProviderRateLimits } from '../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { getBlockedUsageWindows } from '../../../../../shared/agent-usage/rate-limits/rate-limit-spent-windows'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  AccountUsageNotChecked,
  AccountUsageReading,
  AccountUsageUnavailable,
  isClaudeAccountNotChecked
} from '../../status-bar/accounts/AccountUsageGauge'
import { CodexResetActionButton } from '../../status-bar/accounts/CodexResetCredits'
import { canOfferReset } from '../../status-bar/usage/usage-row-actions'
import {
  getTopScopedSection,
  getUsageHeadlineSection,
  shortUsageLabel,
  type UsageSection,
  usedSections
} from '../../status-bar/usage/usage-headline-sections'
import { formatBalanceOnlyLabel } from '../../status-bar/usage/format-compact-extra-usage'
import { UsageBar } from '../../status-bar/usage/usage-meter'
import { getUsageHealthTone } from '../../status-bar/usage/usage-health-tone'
import { formatUsagePercentageLabel } from '../../status-bar/usage/usage-percentage-label'
import { getUsageRosterRowState } from '../../status-bar/usage/usage-roster-row-state'
import { ProviderPanel } from '../../status-bar/usage/provider-usage-panel'
import { UsageUnitLabel } from '../../status-bar/usage/usage-unit-label'
import { validResetAt } from '../../status-bar/usage/usage-reset-caption'
import { formatBlockedUsageReason } from '../../status-bar/usage/usage-blocked-reason'
import { useResetCountdownClock } from '../../status-bar/usage/useResetCountdownClock'

export type AccountCardResetAction = {
  canRedeem: boolean
  creditCount: number
  isRedeeming: boolean
  failed: boolean
  tooltip?: string
  onReset: () => void
}

/** True when an account card can offer the confirmed Use reset action. */
export function canOfferAccountReset({
  reading,
  isActive,
  isWsl,
  canRedeemReset
}: {
  reading: ProviderRateLimits | null
  isActive: boolean
  isWsl: boolean
  canRedeemReset: boolean
}): boolean {
  return Boolean(
    reading &&
    !isWsl &&
    reading.status !== 'error' &&
    (reading.rateLimitResetCredits?.availableCount ?? 0) > 0 &&
    canOfferReset(reading, { canRedeemReset, isSelectedAccount: isActive })
  )
}

function useUsageDisplay(): ReturnType<typeof normalizeUsagePercentageDisplay> {
  return normalizeUsagePercentageDisplay(useAppStoreKey('usagePercentageDisplay'))
}

export function AccountUsageDetails({
  limits
}: {
  limits: ProviderRateLimits | null
}): React.JSX.Element {
  const display = useUsageDisplay()
  return (
    <ProviderPanel
      p={limits}
      usagePercentageDisplay={display}
      headerAction={<UsageUnitLabel display={display} />}
    />
  )
}

export function AccountUsageSummary({
  limits,
  refreshing = false
}: {
  limits: ProviderRateLimits | null
  refreshing?: boolean
}): React.JSX.Element {
  const t = useTranslate()
  const display = useUsageDisplay()
  const headline = limits && getUsageHeadlineSection(limits, t)
  if (!headline || !limits || !Number.isFinite(headline.window.usedPercent)) {
    if (limits && usedSections(limits, t).length > 0) {
      return <AccountUsageNotChecked />
    }
    if (limits && isClaudeAccountNotChecked(limits)) {
      return (
        <AccountUsageUnavailable
          reason={t(
            'auto.components.status.bar.tooltip.claude.waiting.label',
            'Updates when Claude runs'
          )}
        />
      )
    }
    const balance = limits && limits.status !== 'error' && formatBalanceOnlyLabel(limits, t)
    const state = limits && getUsageRosterRowState(limits, false, t)
    return (
      <span className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
        {balance ||
          state?.statusLabel ||
          t('auto.components.status.bar.UsageRosterPanel.noUsageData', 'No usage data')}
      </span>
    )
  }
  // Antigravity shows its Gemini pool and its Claude/GPT pool, as Claude and Codex show two windows.
  const scoped = limits.provider === 'antigravity' ? getTopScopedSection(limits, t) : null
  const windows =
    limits.weekly && limits.session && !scoped
      ? [
          { window: limits.weekly, label: '' },
          { window: limits.session, label: '' }
        ]
      : scoped
        ? [headline, scoped]
        : [headline]
  const blocked = getBlockedUsageWindows(limits)
  return (
    <span
      className={cn(
        'inline-grid w-48 max-w-full min-w-0 grid-cols-[minmax(2.75rem,auto)_minmax(1rem,1fr)_minmax(4rem,auto)] gap-x-1.5 gap-y-1 text-xs tabular-nums @max-[340px]/providers:w-full',
        refreshing && 'motion-safe:animate-pulse'
      )}
    >
      {windows.map((section) => (
        <AccountLimit
          key={
            section === scoped ? 'scoped' : section.window === limits.weekly ? 'weekly' : 'primary'
          }
          limits={limits}
          section={section}
          display={display}
          blocker={blocked.get(section.window)}
        />
      ))}
    </span>
  )
}

function AccountLimit({
  limits,
  section,
  display,
  blocker
}: {
  limits: ProviderRateLimits
  section: UsageSection
  display: ReturnType<typeof useUsageDisplay>
  blocker: UsageSection['window'] | undefined
}) {
  const t = useTranslate()
  const now = useResetCountdownClock([blocker?.resetsAt], blocker !== undefined)
  const blockedReason = formatBlockedUsageReason(limits, blocker, now, t)
  const { usedPercent, resetsAt } = section.window
  const reset = validResetAt(resetsAt)
  const elapsed = useNowSnapshot(
    1_000,
    (now) => reset !== null && reset <= now,
    reset !== null && usedPercent > 0
  )
  const stale =
    limits.status === 'error' || !Number.isFinite(usedPercent) || (elapsed && usedPercent > 0)
  const tone = getUsageHealthTone(usedPercent)
  const period =
    section.window === limits.weekly
      ? t('auto.components.status.bar.tooltip.252c096536', 'Weekly')
      : shortUsageLabel(limits, section, false, t)
  return (
    <span
      className={cn(
        'col-span-3 grid min-w-0 grid-cols-subgrid items-center text-left',
        blocker && 'opacity-50'
      )}
      title={blockedReason ?? undefined}
    >
      <span className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">{period}</span>
      {stale ? (
        <span className="col-span-2 text-right text-status-warning-foreground">
          {t('resourceManager.stale', 'Stale')}
        </span>
      ) : (
        <>
          <UsageBar
            usedPercent={usedPercent}
            display={display}
            tone={blocker ? 'plain' : 'health'}
            className="h-1 w-full motion-reduce:[&>span]:transition-none"
            trackClassName="bg-foreground/10"
          />
          <span
            className={cn(
              'text-right font-medium [overflow-wrap:anywhere]',
              tone === 'healthy' && 'text-foreground',
              tone === 'warning' && 'text-status-warning-foreground',
              tone === 'urgent' && 'text-destructive'
            )}
          >
            {formatUsagePercentageLabel(usedPercent, display, t)}
          </span>
        </>
      )}
    </span>
  )
}

export function AccountCardUsage({
  reading,
  unreadAccountId,
  reset
}: {
  reading: ProviderRateLimits | null
  /** Local Claude account whose missing reading shows as reading or unavailable. */
  unreadAccountId?: string
  reset?: AccountCardResetAction | null
}): React.JSX.Element | null {
  const accountReadInFlight = useAppStoreKey('rateLimits', (rateLimits) =>
    unreadAccountId === undefined || (reading && !isClaudeAccountNotChecked(reading))
      ? false
      : rateLimits.inactiveClaudeAccounts.some(
          (account) => account.accountId === unreadAccountId && account.isFetching
        )
  )
  const showReset = Boolean(reset && (reset.canRedeem || reset.isRedeeming || reset.failed))

  const readInFlight = accountReadInFlight
  const lapsedWhileReading =
    unreadAccountId !== undefined && readInFlight && isClaudeAccountNotChecked(reading)
  const summary =
    reading && !lapsedWhileReading ? (
      <AccountUsageSummary limits={reading} refreshing={reading.status === 'fetching'} />
    ) : readInFlight ? (
      <AccountUsageReading />
    ) : unreadAccountId === undefined ? (
      <AccountUsageSummary limits={null} />
    ) : (
      <AccountUsageUnavailable />
    )

  return (
    <>
      {showReset && reset ? (
        <CodexResetActionButton
          resetCreditCount={reset.creditCount}
          isRedeemingReset={reset.isRedeeming}
          resetFailed={reset.failed}
          tooltip={reset.tooltip}
          onReset={reset.onReset}
          stopRowEvents
        />
      ) : null}
      {summary}
    </>
  )
}
