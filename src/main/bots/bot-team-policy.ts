import { BotsDisabledError, isBotsEnabled } from '../../shared/bots-switch'

export const BOTS_BLOCKED_BY_TEAM = 'Bots are turned off by your team.'

/** There is no team in this build, so a team never turns bots off. */
export function botsBlockedByTeam(): boolean {
  return false
}

export function areHostBotsEnabled(settings: Parameters<typeof isBotsEnabled>[0]): boolean {
  return isBotsEnabled(settings)
}

export function assertTeamAllowsBots(): void {}

export function assertHostBotsEnabled(settings: Parameters<typeof isBotsEnabled>[0]): void {
  if (!isBotsEnabled(settings)) {
    throw new BotsDisabledError()
  }
}
