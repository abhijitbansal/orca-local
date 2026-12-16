/**
 * Which permissions each kind of caller holds, checked once by the dispatcher for every transport.
 *
 * Local-only build: every caller is this host's own desktop or owner-token CLI. Paired desktops,
 * web clients, phones and teammates do not exist here, so anything but the owner is refused.
 */
import type { RpcMethodPermission } from './rpc-method-permission'

export type RpcCallerScope = { kind: 'owner' } | BotShareCallerScope

/** Inert: nothing constructs this scope here. It stays in the union so shared checks keep refusing it. */
export type BotShareCallerScope = {
  kind: 'bot-share'
  botId: string
  accountId: string
  workspaceTier?: true
  viewedBy?: 'owner' | { accountId: string }
  viewsOwnerList?: true
}

export const OWNER_RPC_CALLER_SCOPE: RpcCallerScope = { kind: 'owner' }

/** Returns the refusal message, or null when the caller may invoke the method. */
export function denyRpcMethodForCaller(
  scope: RpcCallerScope,
  methodName: string,
  _permission: RpcMethodPermission | undefined,
  _share?: unknown
): string | null {
  return scope.kind === 'owner' ? null : `Method '${methodName}' is unsupported in this build`
}
