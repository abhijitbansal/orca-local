import { defineLayoutWriteMethod } from '../../layout-write-method'
import { OpenFileTab } from '../../../../../shared/rpc-contract/session-tabs/session-tab-open-file-params'
import { resolveSessionTabTarget } from './session-tab-target'

/** Opens a file or diff beside the workspace's tabs in this computer's window, as `files.open` does:
 *  moving no screen but the caller's. */
export const SESSION_TAB_OPEN_FILE_METHOD = defineLayoutWriteMethod({
  name: 'session.tabs.openFile',
  permission: 'workspace',
  share: 'not-shared',
  params: OpenFileTab,
  handler: async (params, context) => {
    const tabTarget = await resolveSessionTabTarget(params, context)
    await (params.mode === 'diff'
      ? context.runtime.openMobileDiff(
          params.worktree,
          params.relativePath,
          false,
          'caller',
          params.oldPath
        )
      : context.runtime.openMobileFile(params.worktree, params.relativePath, 'caller'))
    return context.runtime.listMobileSessionTabs(params.worktree, tabTarget.clientNavigationId)
  }
})
