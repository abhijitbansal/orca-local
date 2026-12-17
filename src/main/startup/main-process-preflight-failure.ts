import { app, dialog } from 'electron'
import { prepareEarlyMainUiLanguage, translateMain } from '../i18n/main-i18n'
import { formatProfileStateStartupFailure } from '../persistence/profile-state/startup/profile-state-startup-failure'
import { isBackgroundLaunch } from '../window/activation/foreground-activation-policy'
import { mainProcessState as state } from './main-process-state'

/** Ends a failed preflight without showing a Linux dialog before Electron is ready. */
export function handleMainProcessPreflightFailure(error: unknown): void {
  const shouldShowDialog = !state.isServeMode && !isBackgroundLaunch()
  state.desktopActivationGate = null
  const admission = state.profileStateAdmission
  state.profileStateAdmission = undefined
  try {
    admission?.release()
  } catch (releaseError) {
    console.warn('[startup] Could not release profile state admission:', releaseError)
  }

  const showDialogAndExit = (): void => {
    try {
      // Built here so Linux reads the system-language catalog loaded after ready.
      const message =
        formatProfileStateStartupFailure(error, translateMain) ??
        (error instanceof Error ? error.message : String(error))
      dialog.showErrorBox(translateMain('startupFailure.title', 'Orca could not start'), message)
    } catch (dialogError) {
      console.warn('[startup] Could not show startup failure:', dialogError)
    } finally {
      app.exit(1)
    }
  }
  if (process.platform === 'linux' && shouldShowDialog) {
    try {
      void app
        .whenReady()
        .then(prepareEarlyMainUiLanguage)
        .then(showDialogAndExit, () => app.exit(1))
    } catch {
      app.exit(1)
    }
  } else if (shouldShowDialog) {
    // Why: pre-ready exit must stay synchronous, so this can't await the lazily loaded catalog.
    showDialogAndExit()
  } else {
    app.exit(1)
  }
}
