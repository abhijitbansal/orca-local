import type { WorktreeJumpPaletteCreateWorktreeInput } from './worktree-jump-palette-create-worktree-input'
import { isWorktreePaletteCreateActivationAllowed } from '@/lib/workspace/search/worktrees/worktree-palette-create-action'

export function createWorktreeJumpPaletteWorktreeHandler({
  closeModal,
  createWorktreeName,
  liveQueryRef,
  openModal,
  prefetchCreateWorkspaceBaseForComposer,
  recordFeatureInteraction,
  selectionMovedByUserRef,
  skipRestoreFocusRef,
  taskSourceUrl
}: WorktreeJumpPaletteCreateWorktreeInput): () => void {
  return () => {
    const trimmed = createWorktreeName.trim()
    if (liveQueryRef.current.trim() !== trimmed) {
      return
    }
    if (
      !isWorktreePaletteCreateActivationAllowed({
        hasTaskUrlIntent: taskSourceUrl !== null,
        hasCreateName: trimmed.length > 0,
        selectionMovedByUser: selectionMovedByUserRef.current
      })
    ) {
      return
    }
    skipRestoreFocusRef.current = true
    prefetchCreateWorkspaceBaseForComposer(undefined)
    closeModal()
    recordFeatureInteraction('cmd-j-create-workspace')
    const data = trimmed ? { prefilledName: trimmed } : {}
    queueMicrotask(() =>
      openModal('new-workspace-composer', { ...data, telemetrySource: 'command_palette' })
    )
  }
}
