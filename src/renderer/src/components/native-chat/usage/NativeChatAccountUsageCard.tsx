import { agentSessionUsageAccountLabel } from '../../../../../shared/agent-session/lifecycle/accounts/agent-session-usage-account-label'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { AgentSessionAccountUsage } from '../../../../../shared/agent-session/lifecycle/accounts/agent-session-account-usage'
import { normalizeUsagePercentageDisplay } from '../../../../../shared/agent-usage/display/usage-percentage-display'
import { getProviderDisplayName } from '../../../../../shared/agent-usage/display/usage-provider-windows'
import { ProviderIdentityCard } from '../../status-bar/accounts/ProviderIdentityCard'
import { ProviderIcon } from '../../status-bar/usage/provider-usage-panel'

export function NativeChatAccountUsageCard({
  result,
  onRetry
}: {
  result: AgentSessionAccountUsage | null
  onRetry: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const display = normalizeUsagePercentageDisplay(useAppStoreKey('usagePercentageDisplay'))
  const message =
    result === null
      ? null
      : result.status === 'failed'
        ? t('components.native-chat.usage.failed', 'Codex usage couldn’t be loaded. Try again.')
        : result.status === 'unsupported'
          ? result.reason === 'codexVersion'
            ? t(
                'components.native-chat.usage.codexVersion',
                'This Codex version doesn’t report usage. Update Codex.'
              )
            : t(
                'components.native-chat.usage.apiKeyAuth',
                'Codex usage isn’t available with an API key. Sign in to Codex with a ChatGPT account to view usage.'
              )
          : null
  const accountHeading = (
    <div className="mb-2 text-xs text-muted-foreground">
      {t('components.native-chat.usage.account', 'Account used by this chat')}
    </div>
  )
  return (
    <div className="p-3 text-sm text-foreground">
      {result === null ? (
        <>
          {accountHeading}
          <LoadingUsageCard />
        </>
      ) : result.status === 'ok' ? (
        <>
          {accountHeading}
          <ProviderIdentityCard
            p={result.rateLimits}
            accountLabel={agentSessionUsageAccountLabel(result.account, t)}
            usagePercentageDisplay={display}
          />
        </>
      ) : (
        <div className="flex items-center gap-2">
          {message}
          {result?.status === 'failed' ? (
            <Button variant="outline" size="xs" onClick={onRetry}>
              {t('components.native-chat.usage.retry', 'Retry')}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  )
}

/** The loaded card's layout with one usage window, so loading shows roughly the loaded size. */
function LoadingUsageCard(): React.JSX.Element {
  const t = useTranslate()
  const line = 'block rounded bg-foreground/10'
  return (
    <div className="w-full space-y-2 text-xs" aria-busy="true">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-medium">
          <ProviderIcon provider="codex" />
          {getProviderDisplayName('codex')}
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
          <Loader2 className="size-3 animate-spin" />
          {t('components.native-chat.usage.loading', 'Loading Codex usage…')}
        </span>
      </div>
      <Card size="sm">
        <div className="space-y-3 px-2.5">
          <div className="text-sm">
            <span className={`${line} h-5 w-40`} />
          </div>
          <div className="space-y-1">
            <span className={`${line} h-4 w-14`} />
            <div className="h-[6px] w-full rounded-full bg-foreground/10" />
            <span className={`${line} h-4 w-16`} />
          </div>
          <span className={`${line} h-4 w-36`} />
        </div>
      </Card>
    </div>
  )
}
