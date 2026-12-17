import type { BotGroup } from '../../../../shared/bots/bot-group'

export type BotGroupRoomOfSession = {
  group: Pick<BotGroup, 'id' | 'folderWorkspaceId'>
  threadId: string | undefined
}
