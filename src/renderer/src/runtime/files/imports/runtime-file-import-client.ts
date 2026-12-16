import type { ImportItemResult } from '../../../../../shared/file-import/filesystem-import-result'
import type { RuntimeFileOperationArgs } from '../runtime-file-client-types'
import { localAccess, withSshMutationExpectation } from '../runtime-file-routing'
import type { LocalFileAccess } from '../../../../../shared/file-access/local-file-access'
import { createUnsupportedInLocalBuildError } from '../../runtime-environment-unsupported'

export async function importExternalPathsToRuntime(
  context: RuntimeFileOperationArgs,
  sourcePaths: string[],
  destinationDir: string,
  options?: {
    ensureDestinationDir?: boolean
    /** The caller's fence, told the runtime the import's probe proved once it has one. */
    assertCurrent?: (provenRuntimeId?: string) => void
    /** Local imports only; remote destinations stay root-relative. */
    access?: LocalFileAccess
    /** Remote `.orca/drops` uploads: name an extensionless image by its bytes. */
    nameExtensionlessImages?: boolean
    /** A person dropped these: the first call may wake a host stopped idle. A drop is no user
     *  activation in Chromium, so the recent-gesture default would read it as automatic. */
    wake?: true
  }
): Promise<{ results: ImportItemResult[] }> {
  // Why: remote runtimes are removed in this build; a runtime: owner fails closed, never local.
  if (context.target.kind === 'environment') {
    throw createUnsupportedInLocalBuildError()
  }
  return window.api.fs.importExternalPaths(
    withSshMutationExpectation(context, {
      sourcePaths,
      destDir: destinationDir,
      connectionId: context.connectionId,
      ensureDir: options?.ensureDestinationDir,
      ...localAccess(context.connectionId, options?.access)
    })
  )
}
