import { app } from 'electron'

/** The NSIS uninstaller's flag (config/nsis/orca-installer-hooks.nsh); keep the two in sync. */
export const WSL_HOLDER_UNINSTALL_FLAG = '--orca-uninstall-release-wsl-holders'

/**
 * Uninstall only. WSL hosts and their distro holders are not part of this build, so there is
 * nothing to release; the flag is still consumed so the uninstaller never starts the app.
 */
export function runWslHolderUninstallPreflight(argv: readonly string[] = process.argv): boolean {
  if (!argv.includes(WSL_HOLDER_UNINSTALL_FLAG)) {
    return false
  }
  app.exit(0)
  return true
}
