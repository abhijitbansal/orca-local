// Local-only stub: no remote CLI can drive this desktop's browser, so no remote scope is ever active.
export function runInRemoteCliBrowserScope<T>(_scope: unknown, work: () => T): T {
  return work()
}

/** The SSH host a bridged command came from, so its tabs can say who is driving them. */
export type RemoteCliBrowserController = { targetId: string; hostLabel: string }

export function captureRemoteCliBrowserRevocation(): (webContentsId?: number) => void {
  return () => {}
}

export function captureRemoteCliBrowserScope(): {
  bridged: boolean
  revoked?: AbortSignal
  hostRevoked?: AbortSignal
  run<T>(work: () => T): T
} {
  return { bridged: false, run: (work) => work() }
}

/** The workspace an SSH host's command is scoped to, if this call came through the bridge. */
export function remoteCliBrowserScopeWorkspaceId(): string | undefined {
  return undefined
}

export function remoteCliBrowserScopeController(): RemoteCliBrowserController | undefined {
  return undefined
}

export function runOutsideRemoteCliBrowserScope<T>(work: () => T): T {
  return work()
}

export function assertRemoteCliBrowserAccess(_webContentsId?: number): void {}

export function resolveRemoteCliBrowserScopeSelector(
  _selector: string
): Promise<{ id: string }> | null {
  return null
}

export function captureRemoteCliBrowserWorkBound(): <T>(
  work: Promise<T>,
  cancel: () => void
) => Promise<T> {
  return (work) => work
}
