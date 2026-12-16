// Local-only stub: agents are never shared with other people in this build, so every tab list, chat
// and read mark is the owner's. A caller that still claims a share is refused, never treated as owner.
import type { Bot } from '../../../shared/bot-types'
import type { BotRequestAsker } from '../../../shared/bots/bot-acts-for'
import type { RpcCallerScope } from '../../runtime/rpc/callers/rpc-caller-scope'

export type TeammateMethodClass = 'scoped' | 'filtered' | 'own' | 'refused'
export type HostWindowCaller = {
  pairedDeviceId?: string
  pageDeviceOf: (browserPageId: string) => string | null | undefined
  inOwnList?: boolean
}
export type TabTeammate = { botId: string; accountId: string }
export type TeammateTabListKey = `teammate:${string}`
export type TabOwner = 'owner' | 'shared' | TeammateTabListKey
export type TabListRef = {
  readonly workspaceId: string
  readonly holder: TeammateTabListKey | undefined
}
export type TabPerson = 'owner' | TeammateTabListKey
export type NewChatTabPerson = TabPerson | 'no-one'
export type TabListPerson = 'owner' | { accountId: string }

export const HOST_STATE_PERSON: TabPerson = 'owner'

export function teammateMethodClass(_methodName: string): TeammateMethodClass {
  return 'refused'
}

export function browserTarget(_rawParams: unknown): { worktree?: string } {
  return {}
}

export function reachesHostWindow(
  _methodName: string,
  _rawParams: unknown,
  _caller: HostWindowCaller
): boolean {
  return true
}

export function teammateTabListKey(teammate: TabTeammate): TeammateTabListKey {
  return `teammate:${encodeURIComponent(teammate.botId)}:${encodeURIComponent(teammate.accountId)}`
}

export function tabListTeammate(key: TeammateTabListKey): TabTeammate {
  const [, botId = '', accountId = ''] = key.split(':')
  return { botId: decodeURIComponent(botId), accountId: decodeURIComponent(accountId) }
}

export function isTeammateTabList(owner: string): owner is TeammateTabListKey {
  return owner.startsWith('teammate:')
}

export function tabOwnerOf(
  _worktreeId: string,
  _teammate: TabTeammate | null,
  _bots: readonly Pick<Bot, 'id' | 'folderWorkspaceId'>[]
): TabOwner {
  return 'owner'
}

export function selectsInList(
  scope: RpcCallerScope | undefined,
  list: 'host' | TeammateTabListKey
): boolean {
  return scope?.kind !== 'bot-share' && list === 'host'
}

export function splitFocuses(
  _runtime: { terminalHolderOfHandle(handle: string): TeammateTabListKey | undefined },
  scope: RpcCallerScope | undefined,
  _params: { terminal?: string }
): boolean {
  return scope?.kind !== 'bot-share'
}

export function callerTabPerson(_scope: RpcCallerScope | undefined): TabPerson {
  return 'owner'
}

export function actsForTabPerson(
  _bot: Pick<Bot, 'id' | 'shares'>,
  _actsFor: readonly BotRequestAsker[]
): TabPerson {
  return 'owner'
}

export function homeTabListOf(
  _person: TabPerson,
  _worktreeId: string,
  _bots: readonly Pick<Bot, 'id' | 'folderWorkspaceId'>[]
): 'host' | TeammateTabListKey {
  return 'host'
}

export function viewedTabListOf(
  _worktreeId: string,
  person: TabListPerson,
  _bots: readonly Pick<Bot, 'id' | 'folderWorkspaceId' | 'shares'>[]
): 'host' | TeammateTabListKey | null {
  return person === 'owner' ? 'host' : null
}

export function ownsHostReadMarks(scope: RpcCallerScope | undefined): boolean {
  return scope?.kind !== 'bot-share'
}

export function unreadVerdictClient<K>(
  scope: RpcCallerScope | undefined,
  clientKind: K,
  watching: boolean
): K | undefined {
  return !watching && ownsHostReadMarks(scope) ? clientKind : undefined
}
