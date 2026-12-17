// A tool whose tools file names a saved login this computer can't use: nothing is stored under its
// id (a deleted or older-layout file, a moved home folder) or what is stored doesn't open here (a
// reset keychain). This build never asks a server how to replace it, so it is always the key again.
import type { BotToolProblem, BotToolServer } from '../../../shared/bot-tools'
import type { BotToolCredentialsReader } from '../bot-tool-credentials'

export type BotToolLostLogin = 'missing' | 'unreadable'

/** How a lost login is replaced: the key entered again. */
export type BotToolLostLoginFix = 'key'

/** What the relay tells an agent, and `orca bot tools` its owner, about a lost login. */
export const BOT_TOOL_LOST_LOGIN =
  'Orca can’t find this tool’s saved sign-in or key on this computer. Sign in again, or enter its key again, in Orca.'

export function lostBotToolLogin(
  reader: BotToolCredentialsReader,
  server: BotToolServer
): BotToolLostLogin | null {
  const id = 'url' in server ? server.credential : undefined
  if (!id) {
    return null
  }
  return !reader.has(id) ? 'missing' : reader.unreadable(id) ? 'unreadable' : null
}

/** Each lost login among `servers`, by credential id. */
export function lostBotToolLogins(
  reader: BotToolCredentialsReader,
  servers: readonly BotToolServer[]
): Map<string, BotToolLostLoginFix> {
  return new Map(
    servers.flatMap((server) =>
      'url' in server && server.credential && lostBotToolLogin(reader, server)
        ? [[server.credential, 'key' as const] as const]
        : []
    )
  )
}

/** A lost saved login as its row's problem: the key to enter again. */
export function lostBotToolLoginProblems(
  servers: readonly BotToolServer[],
  lost: ReadonlyMap<string, BotToolLostLoginFix>
): Record<string, BotToolProblem> {
  return Object.fromEntries(
    servers.flatMap((server) => {
      const fix = 'url' in server && server.credential ? lost.get(server.credential) : undefined
      if (fix === undefined) {
        return []
      }
      const problem: BotToolProblem = {
        kind: 'failed',
        reason: 'lost-login',
        detail: BOT_TOOL_LOST_LOGIN
      }
      return [[server.name, problem]]
    })
  )
}
