import type { RefObject } from 'react'
import { useConfirmDiscardDraftAction } from '@/components/new-workspace/type-ahead/manage-settings-navigation'

/** Shared mid-create and unsaved-draft guards for NewBotDialog and ImportBotDialog navigation. */
export function useBotDialogLeaveGuards({
  createInFlight,
  hasUnsavedInDialogDraft,
  close
}: {
  createInFlight: RefObject<boolean>
  hasUnsavedInDialogDraft: boolean
  close: () => void
}): {
  confirmIfIdle: (action: () => void) => void
  leaveDialog: (afterClose: () => void) => void
} {
  const closeIfIdle = (): boolean => {
    if (createInFlight.current) {
      return false
    }
    close()
    return true
  }
  const confirmDiscard = useConfirmDiscardDraftAction(hasUnsavedInDialogDraft)
  const confirmIfIdle = (action: () => void): void => {
    if (createInFlight.current) {
      return
    }
    confirmDiscard(() => {
      if (!createInFlight.current) {
        action()
      }
    })
  }
  const leaveDialog = (afterClose: () => void): void =>
    confirmIfIdle(() => {
      if (closeIfIdle()) {
        afterClose()
      }
    })
  return { confirmIfIdle, leaveDialog }
}
