import { MiniMaxIcon } from '../../../status-bar/accounts/provider-icons'
import { Button } from '../../../ui/button'
import { useTranslate } from '@/i18n/use-translate'
import { AccountProvider } from '../account-provider'
import { ACCOUNTS_SECTION_IDS } from '../accounts-search'
import type { UsageCredentialHost } from './usage-credential-host'
import { useMiniMaxCredentials } from './use-minimax-credentials'

/** This build never reads MiniMax usage, so a credential saved earlier can only be deleted. */
export function MiniMaxAccountsSection({
  host
}: {
  host: UsageCredentialHost
}): React.JSX.Element | null {
  const t = useTranslate()
  const credentials = useMiniMaxCredentials(host.owner)
  const { miniMaxConfigured, miniMaxApiKeyConfigured, miniMaxCredentialBusy } = credentials
  if (!miniMaxConfigured && !miniMaxApiKeyConfigured) {
    return null
  }
  const deleteSaved = async (): Promise<void> => {
    if (miniMaxConfigured) {
      await credentials.clearMiniMaxCookie()
    }
    if (miniMaxApiKeyConfigured) {
      await credentials.clearMiniMaxApiKey()
    }
  }
  return (
    <AccountProvider
      id={ACCOUNTS_SECTION_IDS.minimax}
      usageOnly
      name="MiniMax"
      configured
      title={
        <span className="flex items-center gap-2">
          <MiniMaxIcon size={16} />
          {t('auto.components.settings.AccountsPane.5d63bbfbec', 'MiniMax')}
        </span>
      }
    >
      <div className="flex items-center justify-between gap-3 py-3">
        <p className="text-xs text-muted-foreground">
          {t(
            'auto.components.settings.AccountsPane.minimaxSavedUnusedLocal',
            'A MiniMax credential is saved, but this build does not use it.'
          )}
        </p>
        <Button
          variant="outline"
          size="xs"
          disabled={miniMaxCredentialBusy || !credentials.editable}
          onClick={() => void deleteSaved()}
        >
          {t('auto.components.settings.AccountsPane.deleteSavedLocal', 'Delete saved value')}
        </Button>
      </div>
    </AccountProvider>
  )
}
