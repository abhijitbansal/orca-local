import {
  parseExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import type { BrowserCookieImportExecutionResult } from '../browser-slice-contract'
import { retainCookieImportExecutionHost } from '../hosts/browser-host-state'

// Diagnostic text on an unreachable path, not UI copy.
const REMOVED_HOST_COOKIES_DETAIL =
  'Browser profiles on other machines are unsupported in this build.'

/** An old SSH or paired-server profile can share an id with one here; its cookies must never reach that one. */
export function isLocalCookieHost(hostId: ExecutionHostId): boolean {
  return parseExecutionHostId(hostId)?.kind === 'local'
}

export function refusedRemovedHostCookieImport(
  hostId: ExecutionHostId,
  hostLabel: string
): BrowserCookieImportExecutionResult {
  return retainCookieImportExecutionHost(
    { ok: false, reason: REMOVED_HOST_COOKIES_DETAIL },
    hostId,
    hostLabel,
    'client'
  )
}
