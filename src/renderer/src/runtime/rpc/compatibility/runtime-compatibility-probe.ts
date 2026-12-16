import type { RuntimeStatus } from '../../../../../shared/remote-runtime/session-graph/runtime-session-contracts'
import {
  compatibilityEntry,
  getCachedRuntimeCompatibilityCheck,
  rememberRuntimeEnvironmentCompatibility,
  runtimeCompatibilityChecks
} from './runtime-compatibility-cache'
import { createUnsupportedInLocalBuildError } from '../../runtime-environment-unsupported'
import { waitForPromiseWithSignal } from '../../../../../shared/concurrency/abort-signal-reason'

export async function ensureRuntimeEnvironmentCompatible(
  environmentId: string,
  options: {
    timeoutMs?: number
    reuseRecentCompatibilityFailure?: boolean
    expectedEnvironmentPairingRevision?: number
    admissionSignal?: AbortSignal
    /** The caller's own wake intent. */
    wake?: boolean
    /** An automatic caller (a poll, a catalog load). */
    background?: boolean
  } = {}
): Promise<RuntimeStatus | null> {
  const cached = getCachedRuntimeCompatibilityCheck(environmentId, options)
  if (cached) {
    await waitForPromiseWithSignal(cached.check, options.admissionSignal)
    return cached.status
  }
  const entry = compatibilityEntry()
  const check = (async () => {
    // Local-only: remote runtimes are removed, so no environment can be probed.
    throw createUnsupportedInLocalBuildError()
  })()
  entry.check = check
  rememberRuntimeEnvironmentCompatibility(environmentId, entry)
  try {
    await check
    if (runtimeCompatibilityChecks.get(environmentId) === entry) {
      entry.provenCompatible = true
    }
    return entry.status
  } catch (error) {
    if (runtimeCompatibilityChecks.get(environmentId) === entry) {
      // Startup repo/group/folder bursts should pay one offline-host timeout, not three.
      entry.failedAt = Date.now()
    }
    throw error
  }
}

// Why: kept as a fail-closed stub so environment-target branches in kept callers compile;
// no paired runtime exists to probe, so every capability reads as unsupported.
export function getRuntimeEnvironmentStatus(
  _environmentId: string,
  _timeoutMs?: number
): Promise<RuntimeStatus> {
  return Promise.reject(createUnsupportedInLocalBuildError())
}
