import { useCallback, useEffect, useRef, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { AgentIcon } from '@/components/agent/icons/AgentIcon'
import { isLinuxUserAgent } from '@/app-shell/platform/user-agent-platform'
import { translate } from '@/i18n/i18n'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import type { CursorAccountStatus } from '../../../../../../shared/agent-usage/rate-limits/rate-limit-types'
import { AccountProvider } from '../account-provider'
import { ACCOUNTS_SECTION_IDS } from '../accounts-search'

function credentialSourceLabel(
  source: CursorAccountStatus['credentialSource'],
  t: Translate = translate
): string | null {
  if (source === 'keychain' && isLinuxUserAgent()) {
    return t(
      'auto.components.settings.CursorAccountsSection.source.keyring',
      'Linux keyring (cursor-agent)'
    )
  }
  if (source === 'keychain') {
    return t(
      'auto.components.settings.CursorAccountsSection.source.keychain',
      'macOS Keychain (cursor-agent)'
    )
  }
  if (source === 'cli') {
    return t('auto.components.settings.CursorAccountsSection.source.cli', 'Cursor CLI auth file')
  }
  if (source === 'desktop') {
    return t('auto.components.settings.CursorAccountsSection.source.desktop', 'Cursor IDE')
  }
  return null
}

export function CursorAccountsSection(): React.JSX.Element {
  const t = useTranslate()
  const [status, setStatus] = useState<CursorAccountStatus | null>(null)
  const [loading, setLoading] = useState(true)

  // Reject overlapping status reads that finish late with older account state.
  const latestLoad = useRef(0)

  const loadStatus = useCallback(async (): Promise<void> => {
    const generation = latestLoad.current + 1
    latestLoad.current = generation
    const apply = (next: CursorAccountStatus): void => {
      if (latestLoad.current !== generation) {
        return
      }
      setStatus(next)
      setLoading(false)
    }
    try {
      apply(await window.api.cursorAccounts.getStatus())
    } catch (error) {
      console.error('Failed to load Cursor account status:', error)
      apply({
        signedIn: false,
        email: null,
        displayName: null,
        credentialSource: null,
        planType: null,
        tokenFresh: false,
        error: error instanceof Error ? error.message : 'Unable to read Cursor sign-in'
      })
    }
  }, [])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus])

  const signedIn = status?.signedIn === true
  const tokenFresh = status?.tokenFresh === true
  const sourceLabel = credentialSourceLabel(status?.credentialSource ?? null, t)

  return (
    <AccountProvider
      id={ACCOUNTS_SECTION_IDS.cursor}
      name="Cursor"
      configured={signedIn}
      title={
        <span className="flex items-center gap-2">
          <AgentIcon agent="cursor" size={16} />
          {t('auto.components.settings.CursorAccountsSection.title', 'Cursor')}
        </span>
      }
      description={t(
        'auto.components.settings.CursorAccountsSection.subtitleLocal',
        'Shows whether a Cursor sign-in exists on this computer. Orca never changes your Cursor login.'
      )}
    >
      <div className="flex items-start gap-3 py-3">
        <ShieldCheck
          className={cn(
            'mt-0.5 size-4 shrink-0',
            signedIn && tokenFresh ? 'text-foreground' : 'text-muted-foreground'
          )}
        />
        <div className="min-w-0 flex-1 space-y-1">
          {loading ? (
            <p className="text-xs text-muted-foreground">
              {t('auto.components.settings.CursorAccountsSection.loading', 'Loading…')}
            </p>
          ) : signedIn ? (
            <>
              <p className="truncate text-xs font-medium">
                {status?.email ??
                  status?.displayName ??
                  t('auto.components.settings.CursorAccountsSection.signedIn', 'Signed in')}
              </p>
              <p className="text-xs text-muted-foreground">
                {tokenFresh
                  ? sourceLabel
                    ? t(
                        'auto.components.settings.CursorAccountsSection.signedInFromLocal',
                        'Signed in with the session stored in {{source}}.',
                        { source: sourceLabel }
                      )
                    : t(
                        'auto.components.settings.CursorAccountsSection.signedInGenericLocal',
                        'Signed in with the Cursor session stored on this computer.'
                      )
                  : t(
                      'auto.components.settings.CursorAccountsSection.03b21c8df6',
                      'Sign-in expired — run cursor-agent login on the computer running Orca.'
                    )}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-medium">
                {t(
                  'auto.components.settings.CursorAccountsSection.signedOut',
                  'No Cursor sign-in found on this computer'
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {t(
                  'auto.components.settings.CursorAccountsSection.0c5273f43d',
                  'Sign in with Cursor IDE, or run cursor-agent login in a terminal.'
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
