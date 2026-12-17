// Whether bots are on: the user's setting. Kept apart from the bot catalog so workspace activation and the
// app rail can read it without importing the catalog (which imports them).
import type { AppState } from '@/store/types'

export function selectBotsEnabled(state: Pick<AppState, 'settings'>): boolean {
  return state.settings?.botsEnabled !== false
}
