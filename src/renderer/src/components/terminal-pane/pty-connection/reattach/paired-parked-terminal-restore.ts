// Why: paired runtime parking is removed in this build, so no parked remote session is restorable.
export function canRestorePairedParkedTerminal(_ptyId: string): boolean {
  return false
}

// Daemon worktreeId@@shortUuid IDs prevent cross-workspace reattach.
import '../../../../../../shared/terminal/pty/lifecycle/pty-session-id-format'
