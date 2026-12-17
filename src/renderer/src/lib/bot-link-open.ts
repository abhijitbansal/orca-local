import { useAppStore } from '@/store'
import type { Bot } from '../../../shared/bot-types'
import { botTarget } from './bot-hosts'
import { runtimeTargetEnvironmentId } from '@/runtime/rpc/targets/runtime-client-target'
import { sayBotItemNotOpened } from './bot-link-open-feedback'

export { sayBotItemNotOpened }

export const fetchBotHomeFolders = (bot: Bot): Promise<void> =>
  useAppStore
    .getState()
    .fetchFolderWorkspaces({ runtimeEnvironmentId: runtimeTargetEnvironmentId(botTarget(bot)) })
