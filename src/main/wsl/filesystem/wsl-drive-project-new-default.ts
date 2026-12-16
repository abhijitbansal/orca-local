/**
 * Windows-drive projects (`C:\…`) and the queued "runs on Windows" notices. Pinning a new drive
 * project to Windows needs a WSL host to offer, and this build ships none, so only the pure checks
 * the rest of the WSL drive code reads remain.
 */
import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID
} from '../../../shared/execution-host/execution-host'
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'
import { isFolderRepo } from '../../../shared/repository/repo-kind'
import type { Repo } from '../../../shared/repository/repo-types'

/** A local Git repo on a Windows drive (`C:\…`): the only kind the WSL Git router can move. */
export function isWindowsDriveLocalGitRepo(
  repo: Pick<Repo, 'path' | 'kind' | 'executionHostId' | 'connectionId'>
): boolean {
  return (
    getRepoExecutionHostId(repo) === LOCAL_EXECUTION_HOST_ID &&
    !isFolderRepo(repo) &&
    /^[A-Za-z]:[\\/]/.test(repo.path)
  )
}

/** Drops `repoIds` from the queued notices; null when none was queued. Read and written in one turn, so a
 * repo queued meanwhile is never lost. */
export function withoutWslRuntimeRetiredNotices(
  settings: Pick<GlobalSettings, 'wslRuntimeRetiredNoticeRepoIds'>,
  repoIds: readonly string[]
): Pick<GlobalSettings, 'wslRuntimeRetiredNoticeRepoIds'> | null {
  const queued = settings.wslRuntimeRetiredNoticeRepoIds ?? []
  const kept = queued.filter((id) => !repoIds.includes(id))
  return kept.length === queued.length ? null : { wslRuntimeRetiredNoticeRepoIds: kept }
}
