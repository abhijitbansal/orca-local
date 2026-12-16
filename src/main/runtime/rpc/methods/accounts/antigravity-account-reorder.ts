import { AntigravityAccountReorderParams } from '../../../../../shared/rpc-contract/accounts/antigravity-accounts-params'
import { getAntigravityAccountService } from '../../../../antigravity/native-account-host'
import { defineMethod } from '../../core'
import { withAntigravityChatBackend } from './antigravity-chat-backend'
import { rateLimitTargetOf } from './antigravity-rate-limit-target'

export const antigravityAccountReorderMethod = defineMethod({
  name: 'accounts.antigravityReorder',
  permission: 'accounts-admin',
  share: 'not-shared',
  params: AntigravityAccountReorderParams,
  handler: async ({ target, accountIds }, { runtime }) => {
    const service = await getAntigravityAccountService(target)
    await service.reorderAccounts(accountIds)
    void runtime
      .getUsageRateLimits?.()
      ?.syncAntigravityAccountsSnapshot(rateLimitTargetOf(target))
      .catch(() => {})
    return withAntigravityChatBackend(runtime, target, await service.listAccounts())
  }
})
