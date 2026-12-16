import { app, type Session } from 'electron'

// macOS uses the system checker and downloads nothing; elsewhere Chromium fetches dictionaries from a Google host.
export function disableSpellcheckerDictionaryDownloads(defaultSession: Session): void {
  if (process.platform === 'darwin') {
    return
  }
  defaultSession.setSpellCheckerEnabled(false)
  app.on('session-created', (created) => created.setSpellCheckerEnabled(false))
}
