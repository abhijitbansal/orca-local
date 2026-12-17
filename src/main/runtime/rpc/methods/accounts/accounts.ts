import { defineMethod, defineStreamingMethod, type RpcContext, notShared } from '../../core'
import { ACCOUNT_RENAME_METHODS } from './account-rename-methods'
import { DATA_ACCOUNT_METHODS } from './data-account-methods'
import type { OrcadFeature } from '../../startup/orcad-readiness'
import { rpcCallerOperationKey } from '../../callers/rpc-caller-identity'
import { HostAccountSignInFlows } from '../../../agent-session/environment/host-account-sign-in-flows'
import type { OrcaRuntimeService } from '../../../orca-runtime'
import {
  AccountsUnsubscribeParams,
  AddClaudeFromConfigDirParams,
  BeginClaudeSignInParams,
  FinishClaudeSignInParams,
  AddCodexFromHomeParams,
  ListAccountsParams,
  RemoveAccountParams,
  SelectAccountParams,
  SelectClaudeAccountParams,
  SelectCodexAccountForTargetParams,
  HostAccountSignInStartParams,
  HostAccountSignInWaitParams,
  HostAccountSignInFlowParams,
  HostAccountSignInCodeParams
} from '../../../../../shared/rpc-contract/accounts/accounts-params'
import { HostAccountLaunchEnvParams } from '../../../../../shared/agent-launch/startup/host-account-launch-env'

// Same-millisecond subscriptions must not evict each other's cleanup.
let accountsSubscriptionSeq = 0

const hostSignIns = new WeakMap<OrcaRuntimeService, HostAccountSignInFlows>()
function hostSignInFlows(runtime: OrcaRuntimeService): HostAccountSignInFlows {
  let flows = hostSignIns.get(runtime)
  if (!flows) {
    flows = new HostAccountSignInFlows((provider, channel, accountId) =>
      runtime.runHostAccountSignIn(provider, channel, accountId)
    )
    hostSignIns.set(runtime, flows)
  }
  return flows
}

/** The caller a sign-in belongs to, as its transport proved it; one it can't name gets none. */
function signInOwner({ caller }: Pick<RpcContext, 'caller'>): string {
  if (!caller) {
    throw new Error('This client cannot add accounts on this host.')
  }
  return rpcCallerOperationKey(caller)
}

const ACCOUNT_METHOD_DEFINITIONS = [
  // Only the owning desktop pushes this host's account launch environment, including WSL.
  defineMethod({
    name: 'accounts.setHostLaunchEnv',
    ...notShared('accounts-admin'),
    params: HostAccountLaunchEnvParams,
    handler: async (params, { runtime, clientKind }) => {
      if (clientKind === 'mobile') {
        throw new Error('Only the Orca desktop that owns this host can set its accounts.')
      }
      runtime.setHostAccountLaunchEnv(params)
      return {}
    }
  }),
  defineMethod({
    name: 'accounts.list',
    ...notShared('workspace'),
    params: ListAccountsParams,
    // Why: `refreshUsage` stays in the schema for older clients; there is no vendor usage to refresh.
    handler: async (_params, { runtime }) => runtime.getAccountsSnapshot()
  }),
  defineMethod({
    name: 'accounts.selectClaude',
    ...notShared('accounts-admin'),
    params: SelectClaudeAccountParams,
    handler: async ({ accountId, ...options }, { runtime }) =>
      runtime.selectClaudeAccount(accountId, options)
  }),
  defineMethod({
    name: 'accounts.selectCodex',
    ...notShared('accounts-admin'),
    params: SelectAccountParams,
    handler: async (params, { runtime }) => runtime.selectCodexAccount(params.accountId)
  }),
  defineMethod({
    // Use a distinct RPC: old hosts strip unknown target fields and could otherwise clear the host slot.
    name: 'accounts.selectCodexForTarget',
    ...notShared('accounts-admin'),
    params: SelectCodexAccountForTargetParams,
    handler: async (params, { runtime }) =>
      runtime.selectCodexAccountForTarget(params.accountId, params.target)
  }),
  defineMethod({
    name: 'accounts.removeClaude',
    ...notShared('accounts-admin'),
    params: RemoveAccountParams,
    handler: async (params, { runtime }) => runtime.removeClaudeAccount(params.accountId)
  }),
  defineMethod({
    name: 'accounts.removeCodex',
    ...notShared('accounts-admin'),
    params: RemoveAccountParams,
    handler: async (params, { runtime }) => runtime.removeCodexAccount(params.accountId)
  }),
  ...ACCOUNT_RENAME_METHODS,
  defineMethod({
    name: 'accounts.addClaudeFromConfigDir',
    ...notShared('accounts-admin'),
    params: AddClaudeFromConfigDirParams,
    handler: async () => {
      throw new Error(
        'Update the Orca CLI to add accounts. Importing Claude logins is no longer supported.'
      )
    }
  }),
  // Local only: sign-in opens claude auth login on the execution host.
  defineMethod({
    name: 'accounts.beginClaudeSignIn',
    ...notShared('accounts-admin'),
    params: BeginClaudeSignInParams,
    handler: async (params, { runtime, clientKind }) => {
      if (clientKind !== undefined) {
        throw new Error('Sign in on the Orca execution host.')
      }
      return runtime.beginClaudeSignIn(params)
    }
  }),
  defineMethod({
    name: 'accounts.finishClaudeSignIn',
    ...notShared('accounts-admin'),
    params: FinishClaudeSignInParams,
    handler: async (params, { runtime, clientKind }) => {
      if (clientKind !== undefined) {
        throw new Error('Sign in on the Orca execution host.')
      }
      return runtime.finishClaudeSignIn(params)
    }
  }),
  defineMethod({
    name: 'accounts.cancelClaudeSignIn',
    ...notShared('accounts-admin'),
    params: FinishClaudeSignInParams,
    handler: async (params, { runtime, clientKind }) => {
      if (clientKind !== undefined) {
        throw new Error('Sign in on the Orca execution host.')
      }
      await runtime.cancelClaudeSignIn(params)
      return {}
    }
  }),
  ...DATA_ACCOUNT_METHODS,
  defineMethod({
    name: 'accounts.addCodexFromHome',
    ...notShared('accounts-admin'),
    params: AddCodexFromHomeParams,
    handler: async (params, { runtime, clientKind }) => {
      if (clientKind !== undefined) {
        throw new Error('Adding Codex accounts is only available on the Orca host runtime.')
      }
      return runtime.addCodexAccountFromHome(params.sourceHome, {
        runtime: params.runtime,
        wslDistro: params.wslDistro ?? null
      })
    }
  }),
  // Credentials stay on this host; the caller opens the page and relays its code (#20009).
  defineMethod({
    name: 'accounts.hostSignInStart',
    ...notShared('accounts-admin'),
    params: HostAccountSignInStartParams,
    handler: async ({ provider, accountId }, ctx) =>
      hostSignInFlows(ctx.runtime).start(signInOwner(ctx), provider, accountId)
  }),
  defineMethod({
    name: 'accounts.hostSignInWait',
    ...notShared('accounts-admin'),
    params: HostAccountSignInWaitParams,
    handler: async ({ flowId, afterRevision }, ctx) =>
      hostSignInFlows(ctx.runtime).wait(signInOwner(ctx), flowId, afterRevision, ctx.signal)
  }),
  defineMethod({
    name: 'accounts.hostSignInSubmitCode',
    ...notShared('accounts-admin'),
    params: HostAccountSignInCodeParams,
    handler: async ({ flowId, code }, ctx) =>
      hostSignInFlows(ctx.runtime).submitCode(signInOwner(ctx), flowId, code)
  }),
  defineMethod({
    name: 'accounts.hostSignInCancel',
    ...notShared('accounts-admin'),
    params: HostAccountSignInFlowParams,
    handler: async ({ flowId }, ctx) =>
      hostSignInFlows(ctx.runtime).cancel(signInOwner(ctx), flowId)
  }),
  // Why: streaming counterpart so mobile usage bars refresh in place when the
  // desktop's 5-minute rate-limit poll completes or when the user switches
  // accounts on either side. Mirrors the notifications.subscribe pattern.
  defineStreamingMethod({
    name: 'accounts.subscribe',
    ...notShared('workspace'),
    params: null,
    handler: async (_params, { runtime, connectionId }, emit) => {
      await new Promise<void>((resolve) => {
        const unsubscribe = runtime.onAccountsChanged((snapshot) => {
          emit({ type: 'snapshot', snapshot })
        })

        // Why: scope the id by connectionId so two sockets from the same
        // device (host + accounts screen) cannot evict each other through
        // registerSubscriptionCleanup's "existing key" branch, and append a
        // per-process counter so two concurrent subscribes on the same
        // socket also can't collide.
        const seq = ++accountsSubscriptionSeq
        const subscriptionId = `accounts-${connectionId ?? 'inproc'}-${seq}`
        runtime.registerSubscriptionCleanup(
          subscriptionId,
          () => {
            unsubscribe()
            emit({ type: 'end' })
            resolve()
          },
          connectionId
        )

        // The snapshot read is async; a failed read ends the subscription instead of leaving it open.
        void Promise.resolve(runtime.getAccountsSnapshot())
          .then((snapshot) => {
            emit({ type: 'ready', subscriptionId, snapshot })
          })
          .catch(() => runtime.cleanupSubscription(subscriptionId))
      })
    }
  }),
  defineMethod({
    name: 'accounts.unsubscribe',
    ...notShared('workspace'),
    params: AccountsUnsubscribeParams,
    handler: async (params, { runtime }) => {
      runtime.cleanupSubscription(params.subscriptionId)
      return { unsubscribed: true }
    }
  })
]

// The desktop's launch-env push and unsubscribes never touch the account services.
const ACCOUNT_SERVICE_FREE_METHODS: ReadonlySet<string> = new Set([
  'accounts.setHostLaunchEnv',
  'accounts.unsubscribe'
])

export const ACCOUNT_METHODS = ACCOUNT_METHOD_DEFINITIONS.map((method) =>
  ACCOUNT_SERVICE_FREE_METHODS.has(method.name)
    ? method
    : { ...method, requires: ['accounts'] satisfies OrcadFeature[] }
)
