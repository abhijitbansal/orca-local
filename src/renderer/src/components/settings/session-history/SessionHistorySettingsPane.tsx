import { useEffect, useRef, useState } from 'react'
import type { GlobalSettings } from '../../../../../shared/settings/global-settings-types'
import {
  AiVaultSearchSettingsSchema,
  resolveAiVaultSearchSettings
} from '../../../../../shared/ai-vault/search/ai-vault-search-settings'
import {
  getLocalExecutionHostLabel,
  LOCAL_EXECUTION_HOST_ID
} from '../../../../../shared/execution-host/execution-host'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { translateLocalExecutionHostLabel } from '@/runtime/hosts/display/execution-host-label'
import { isWebClientLocation } from '@/app-shell/platform/web-client-location'
import { translate } from '@/i18n/i18n'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { SettingsRow } from '../form-controls/SettingsFormControls'
import { SettingsGroup } from '../section-layout/SettingsGroup'
import { SessionSearchAdvancedSection } from './SessionSearchAdvancedSection'
import { SessionHistoryComputerRow } from './SessionHistoryComputerRow'
import { SessionSearchComputerList } from './SessionSearchComputerList'
import type { SessionSearchComputerEntry } from './session-search-computer-rollup'
import {
  sessionSearchCheckingMessage,
  sessionSearchReadErrorMessage,
  sessionSearchStatusDetails,
  sessionSearchStatusMessage
} from '../../session-search/session-search-status'
import { useSessionSearchStatus } from '../../session-search/use-session-search-status'
import { appStoreActions } from '@/store/actions'

export function SessionHistorySettingsPane({
  settings,
  updateSettings
}: {
  settings: GlobalSettings
  updateSettings: (updates: Partial<GlobalSettings>) => Promise<void>
}): React.JSX.Element {
  const t = useTranslate()
  const intlLocale = useIntlLocale()
  const policy = resolveAiVaultSearchSettings(settings)
  const isWebClient = isWebClientLocation()
  const closeSettingsPage = appStoreActions.closeSettingsPage
  const showAiVaultSearch = appStoreActions.showAiVaultSearch
  const markFeatureTipsSeen = appStoreActions.markFeatureTipsSeen
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)
  const localRead = useSessionSearchStatus({
    executionHostId: LOCAL_EXECUTION_HOST_ID,
    active: policy.enabled && !isWebClient,
    refresh
  })
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const localEntry: SessionSearchComputerEntry = {
    id: LOCAL_EXECUTION_HOST_ID,
    name: translateLocalExecutionHostLabel(getLocalExecutionHostLabel()),
    state: policy.enabled ? 'on' : 'off'
  }
  function writePolicy(updates: Partial<typeof policy>): Promise<void> {
    if (updates.enabled !== undefined) {
      // Changing search proves discovery; later disabling it must not re-offer the tip.
      markFeatureTipsSeen(['agent-session-search'])
    }
    return updateSettings({
      aiVaultSearch: AiVaultSearchSettingsSchema.parse({ ...policy, ...updates })
    })
  }

  async function save(updates: Partial<typeof policy>): Promise<void> {
    setBusy(true)
    setError(null)
    try {
      await writePolicy(updates)
    } catch {
      if (mounted.current) {
        setError(saveErrorMessage())
      }
    } finally {
      if (mounted.current) {
        setBusy(false)
      }
    }
  }

  function toggleEnabled(): Promise<void> {
    return save({ enabled: !policy.enabled })
  }

  /** False when the settings write failed or the pane went away, so the delete is skipped. */
  async function turnSearchOffBeforeDelete(): Promise<boolean> {
    try {
      await writePolicy({ enabled: false })
    } catch {
      if (mounted.current) {
        setError(saveErrorMessage())
      }
      return false
    }
    return mounted.current
  }

  // Disabled search must not display progress from an earlier status response.
  const localStatus = policy.enabled ? localRead.status : null
  let localStatusText: string | undefined
  if (policy.enabled) {
    localStatusText = localRead.failed
      ? sessionSearchReadErrorMessage(t)
      : localStatus
        ? sessionSearchStatusMessage(localStatus, t, intlLocale)
        : sessionSearchCheckingMessage(t)
  }

  return (
    <SettingsGroup>
      <div data-settings-row="" className="space-y-1 py-3">
        <Label className="select-text">
          {t('sessionHistory.settings.indexComputers', 'Search inside sessions')}
        </Label>
        <p className="select-text text-xs text-muted-foreground">
          {isWebClient
            ? t(
                'sessionHistory.settings.webUnsupported',
                'Turn on session search from the Orca desktop app on that computer.'
              )
            : t(
                'sessionHistory.settings.computersConsent',
                'Each computer keeps its own searchable index of agent conversations. Authenticated paired clients can receive search results.'
              )}
        </p>
      </div>
      <SessionSearchComputerList
        local={
          <SessionHistoryComputerRow
            kind="local"
            name={localEntry.name}
            checked={policy.enabled}
            disabled={busy || isWebClient}
            onToggle={() => void toggleEnabled()}
            {...(isWebClient || localStatusText === undefined
              ? {}
              : { status: localStatusText, details: sessionSearchStatusDetails(localStatus, t) })}
          />
        }
        servers={[]}
      />
      {isWebClient ? null : (
        <SettingsRow
          label={t('sessionHistory.settings.openInSidebar', 'Open in the sidebar')}
          description={t(
            'sessionHistory.settings.openInSidebarCopy',
            'Type what you remember, or ask an agent: “find the session where we fixed the login timeout.”'
          )}
          control={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                showAiVaultSearch()
                closeSettingsPage()
              }}
            >
              {t('sessionHistory.settings.open', 'Open')}
            </Button>
          }
        />
      )}
      <SessionSearchAdvancedSection
        enabled={policy.enabled}
        disabled={isWebClient}
        turnSearchOff={turnSearchOffBeforeDelete}
        onError={setError}
        onCleared={() => setRefresh((value) => value + 1)}
      />
      {error ? (
        <p role="alert" className="pb-3 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </SettingsGroup>
  )
}

function saveErrorMessage(): string {
  return translate('sessionHistory.settings.saveError', 'Could not save. Try again.')
}
