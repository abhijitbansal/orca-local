// A saved sign-in's state, read from the store alone. This build never signs in, refreshes or
// revokes: a sign-in an earlier Orca saved stays on disk and shows here, but no token leaves it.
import type { BotToolSignInStatus } from '../../../shared/bot-tool-sign-in'
import type { BotToolOAuthEntry } from '../bot-tool-credentials'

function tokenExpired(entry: BotToolOAuthEntry): boolean {
  const seconds = entry.record.tokens?.expires_in
  // A token that states no lifetime is taken at its word, not refreshed on a guess.
  if (seconds === undefined || entry.record.obtainedAt === undefined) {
    return false
  }
  return entry.record.obtainedAt + seconds * 1000 <= Date.now()
}

/** The row's state; null when the tool isn't one Orca signs in to. */
export function botToolSignInStatusOf(entry: BotToolOAuthEntry | null): BotToolSignInStatus | null {
  if (!entry) {
    return null
  }
  const { tokens, lost, problem } = entry.record
  const shown = problem ? { problem } : {}
  if (tokens) {
    if (!tokens.refresh_token && tokenExpired(entry)) {
      return { state: 'lost', ...shown }
    }
    return { state: 'signed-in', limited: !tokens.refresh_token }
  }
  return lost ? { state: 'lost', ...shown } : { state: 'signed-out', ...shown }
}
