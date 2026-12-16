// Whose work a chat or a worker is. This build has one person, so every chat, Dispatch and Task is the
// owner's, unless a chat is someone's Home; a stamp an earlier Orca left for a teammate is ignored and
// stays where it is.
import { sameBotHome, type BotHomeOf } from '../../shared/bots/bot-home-of'

export type WorkPerson = BotHomeOf

/** Whether work is `reader`'s own. */
export function isWorkOf(person: WorkPerson, reader: BotHomeOf): boolean {
  return sameBotHome(person, reader)
}

/** The people of these chats, Dispatches and Tasks: the owner for each, or the Home a chat is of. */
export function readWorkPeople(ids: {
  chats?: readonly { chatId: string; whoseHome?: BotHomeOf }[]
  dispatchIds?: readonly string[]
  taskIds?: readonly string[]
}): {
  chats: Map<string, WorkPerson>
  dispatches: Map<string, WorkPerson>
  tasks: Map<string, WorkPerson>
} {
  const owner = (keys: readonly string[]): Map<string, WorkPerson> =>
    new Map(keys.map((key): [string, WorkPerson] => [key, 'owner']))
  return {
    chats: new Map(
      (ids.chats ?? []).map(({ chatId, whoseHome }): [string, WorkPerson] => [
        chatId,
        whoseHome ?? 'owner'
      ])
    ),
    dispatches: owner(ids.dispatchIds ?? []),
    tasks: owner(ids.taskIds ?? [])
  }
}
