import { BotFailureError } from '../../shared/bots/bot-failure-copy'
import { botGroupRemoteKey } from '../../shared/bots/bot-group'

type RemoteMember = Parameters<typeof botGroupRemoteKey>[0]

/** Every member runs on this computer: remote members a room already holds stay as saved, none join. */
export function assertNoNewRemoteMembers(
  requested: readonly RemoteMember[] | undefined,
  saved: readonly RemoteMember[] = []
): void {
  const kept = new Set(saved.map(botGroupRemoteKey))
  if ((requested ?? []).some((member) => !kept.has(botGroupRemoteKey(member)))) {
    throw new BotFailureError('groupLocalOnly')
  }
}
