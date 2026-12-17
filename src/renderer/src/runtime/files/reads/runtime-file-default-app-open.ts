import { LOCAL_EXECUTION_HOST_ID } from '../../../../../shared/execution-host/execution-host'
import { LocalOnlyUnsupportedError } from '../../../../../shared/local-only-unsupported-error'
import { createUnsupportedInLocalBuildError } from '../../runtime-environment-unsupported'
import type { RuntimeFileDownloadResult, RuntimeFileReadArgs } from '../runtime-file-client-types'

/** True when this client's OS can open the file in place; any other file is unsupported in this build. */
export function isClientLocalRuntimeFile(
  source: Pick<RuntimeFileReadArgs, 'target' | 'connectionId'>
): boolean {
  return source.target.kind === 'local' && !source.connectionId
}

/** True when this client's default app opens the file without downloading a copy first. */
export function opensRuntimeFileInPlace(
  source: Pick<RuntimeFileReadArgs, 'target' | 'connectionId'>
): boolean {
  return isClientLocalRuntimeFile(source)
}

/** Null for a file already on this client; a file on an SSH or paired host has no download route here. */
export async function downloadRuntimeFileToClient(
  source: RuntimeFileReadArgs
): Promise<RuntimeFileDownloadResult | null> {
  if (source.target.kind !== 'local') {
    throw createUnsupportedInLocalBuildError()
  }
  if (source.connectionId) {
    throw new LocalOnlyUnsupportedError('ssh', 'downloadFile')
  }
  return null
}

/** Opens a local file with this client's default app. False when no app opened it. */
export async function openRuntimeFileWithDefaultApp(
  source: RuntimeFileReadArgs,
  { isCurrent = () => true }: { isCurrent?: () => boolean } = {}
): Promise<boolean> {
  await downloadRuntimeFileToClient(source)
  if (!isCurrent()) {
    return true
  }
  return window.api.shell.openFilePath(source.filePath, LOCAL_EXECUTION_HOST_ID)
}
