import { app, type Session } from 'electron'

// A loopback port nothing listens on, so a dictionary request that still starts goes nowhere.
const UNREACHABLE_DICTIONARY_URL = 'http://127.0.0.1:9/'

/** Whether this platform's Chromium fetches spellcheck dictionaries from a Google host; macOS uses the system checker. */
export function spellcheckerDownloadsDictionaries(): boolean {
  return process.platform !== 'darwin'
}

/** Window preferences that keep a renderer from asking for a dictionary at all. */
export function spellcheckerWindowPreferences(): { spellcheck?: false } {
  return spellcheckerDownloadsDictionaries() ? { spellcheck: false } : {}
}

function blockDictionaryDownloads(session: Session): void {
  session.setSpellCheckerEnabled(false)
  session.setSpellCheckerDictionaryDownloadURL(UNREACHABLE_DICTIONARY_URL)
}

export function disableSpellcheckerDictionaryDownloads(defaultSession: Session): void {
  if (!spellcheckerDownloadsDictionaries()) {
    return
  }
  blockDictionaryDownloads(defaultSession)
  app.on('session-created', blockDictionaryDownloads)
}
