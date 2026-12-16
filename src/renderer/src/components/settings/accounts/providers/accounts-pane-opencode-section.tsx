import { translate } from '../../../../i18n/i18n'
import type { Translate } from '../../../../i18n/use-translate'
import { Button } from '../../../ui/button'
import { OpenCodeGoIcon } from '../../../status-bar/accounts/provider-icons'
import { AccountProvider } from '../account-provider'
import type { AccountsPaneSectionModel } from '../accounts-pane-types'

/** This build never reads OpenCode Go usage, so a value saved earlier can only be deleted. */
export function renderOpenCodeAccountsSection(
  model: AccountsPaneSectionModel,
  t: Translate = translate
): React.JSX.Element | null {
  const { recordFeatureInteraction, settings, updateSettings } = model
  const saved = Boolean(
    settings.opencodeGoApiKey || settings.opencodeSessionCookie || settings.opencodeWorkspaceId
  )
  if (!saved) {
    return null
  }
  return (
    <AccountProvider
      key="opencode-go"
      id="accounts-opencode-go"
      usageOnly
      name="OpenCode Go"
      configured
      title={
        <span className="flex items-center gap-2">
          <OpenCodeGoIcon size={16} />
          {t('auto.components.settings.AccountsPane.4ac10b4d08', 'OpenCode Go')}
        </span>
      }
    >
      <div className="flex items-center justify-between gap-3 py-3">
        <p className="text-xs text-muted-foreground">
          {t(
            'auto.components.settings.AccountsPane.opencodeGoSavedUnusedLocal',
            'An OpenCode Go value is saved, but this build does not use it.'
          )}
        </p>
        <Button
          variant="outline"
          size="xs"
          onClick={() => {
            recordFeatureInteraction('usage-tracking')
            updateSettings({
              opencodeGoApiKey: '',
              opencodeSessionCookie: '',
              opencodeWorkspaceId: ''
            })
          }}
        >
          {t('auto.components.settings.AccountsPane.deleteSavedLocal', 'Delete saved value')}
        </Button>
      </div>
    </AccountProvider>
  )
}
