import {
  getEffectiveNotificationSoundId,
  type NotificationSettings
} from '../../../../shared/notifications/notification-settings-types'
import { reserveNotificationCooldown } from '../../../../shared/notifications/notification-burst-cooldown'
import { getRuntimeDesktopSurface } from '../../construction/runtime-desktop-surface'

/** Host news for its owner with no agent turn behind it; `id` keys its cooldown. */
export type OwnerNotice = {
  id: string
  title: string
  body: string
  /** Where a click on the desktop banner opens. */
  worktreeId?: string
  paneKey?: string
  /** Kept so callers that still name it compile; this build has no phone to tell. */
  phone?: false
  /** False when this host's windows already show it, like an access request's toast. */
  desktop?: false
}

export class RuntimeMobileNotificationController {
  private readonly ownerNoticeCooldown = new Map<string, number>()

  async dispatchPlugin(input: {
    pluginId: string
    title: string
    body?: string
  }): Promise<{ delivered: boolean }> {
    const title = `${input.pluginId}: ${input.title}`
    const body = input.body ?? ''
    let delivered = false
    try {
      delivered = getRuntimeDesktopSurface().showNotification({ title, body })
    } catch {
      // Headless runtimes have no banner to show.
    }
    return { delivered }
  }

  /** A banner here, under the notifications switch, once per cooldown for each id. */
  dispatchOwnerNotice(
    notice: OwnerNotice,
    settings:
      | Pick<
          NotificationSettings,
          'enabled' | 'customSoundId' | 'customSoundPath' | 'customSoundVolume'
        >
      | undefined
  ): void {
    const now = Date.now()
    if (
      settings?.enabled === false ||
      !reserveNotificationCooldown(this.ownerNoticeCooldown, notice.id, now)
    ) {
      return
    }
    if (notice.desktop === false) {
      return
    }
    const { title, body, worktreeId, paneKey } = notice
    const sound = settings && {
      id: getEffectiveNotificationSoundId(settings),
      volume: settings.customSoundVolume
    }
    try {
      getRuntimeDesktopSurface().showNotification({ title, body, sound, worktreeId, paneKey })
    } catch {
      // Headless runtimes have no banner to show.
    }
  }
}
