import { PACKAGED_BUNDLE_ID } from '../../shared/packaged-app-identity'

// Dev launches run a rebranded Electron.app whose bundle ID the launcher exports.
export function getMacosNotificationBundleId(): string {
  return process.env.ORCA_DEV_MACOS_BUNDLE_ID ?? PACKAGED_BUNDLE_ID
}
