import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, ShieldCheck } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { GrokAccountStatus } from '../../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { openAppHttpLinkFromAnchor } from '@/lib/browser/navigation/app-http-link-open'
import { AccountProvider } from '../account-provider'
import { ACCOUNTS_SECTION_IDS } from '../accounts-search'
const GROK_CLI_DOCS_URL = 'https://docs.x.ai/build/overview'

export function GrokAccountsSection(): React.JSX.Element {
  const t = useTranslate()
  const [status, setStatus] = useState<GrokAccountStatus | null>(null)
  const [loading, setLoading] = useState(true)

  const loadStatus = useCallback(async (): Promise<void> => {
    try {
      const next = await window.api.grokAccounts.getStatus()
      setStatus(next)
    } catch (error) {
      console.error('Failed to load Grok account status:', error)
      setStatus({
        signedIn: false,
        email: null,
        teamId: null,
        tokenFresh: false,
        error: error instanceof Error ? error.message : 'Unable to read Grok sign-in'
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  const signedIn = status?.signedIn === true

  return (
    <AccountProvider
      id={ACCOUNTS_SECTION_IDS.grok}
      name="Grok (xAI)"
      configured={signedIn}
      title={
        <span className="flex items-center gap-2">
          <AgentIcon agent="grok" size={16} />
          {t('auto.components.settings.GrokAccountsSection.a1b2c3d4e5', 'Grok (xAI)')}
        </span>
      }
      description={t(
        'auto.components.settings.GrokAccountsSection.descriptionLocal',
        'Shows whether the Grok CLI is signed in on this computer.'
      )}
      action={
        <a
          href={GROK_CLI_DOCS_URL}
          target="_blank"
          onClick={openAppHttpLinkFromAnchor}
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          {t('auto.components.settings.GrokAccountsSection.0d8e77bc40', 'Grok CLI docs')}
          <ExternalLink className="size-3" />
        </a>
      }
    >
      <div className="flex items-start gap-3 py-3">
        <ShieldCheck
          className={cn(
            'mt-0.5 size-4 shrink-0',
            signedIn ? 'text-foreground' : 'text-muted-foreground'
          )}
        />
        <div className="min-w-0 flex-1 space-y-1">
          {loading ? (
            <p className="text-xs text-muted-foreground">
              {t('auto.components.settings.GrokAccountsSection.ad47a33f72', 'Loading…')}
            </p>
          ) : signedIn ? (
            <p className="truncate text-xs font-medium">
              {status?.email ??
                t('auto.components.settings.GrokAccountsSection.b2c3d4e5f6', 'Signed in')}
            </p>
          ) : (
            <>
              <p className="text-xs font-medium">
                {t(
                  'auto.components.settings.GrokAccountsSection.e5f6a7b8c9',
                  'Not signed in to Grok CLI'
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {t(
                  'auto.components.settings.GrokAccountsSection.9f335f1662',
                  'In a terminal, run grok login.'
                )}
              </p>
            </>
          )}
          {status?.error ? <p className="text-xs text-destructive">{status.error}</p> : null}
        </div>
      </div>
    </AccountProvider>
  )
}
