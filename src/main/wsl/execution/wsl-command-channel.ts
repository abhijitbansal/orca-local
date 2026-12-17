import type { ChildProcessWithoutNullStreams } from 'node:child_process'

/** How long a closed wsl.exe child's guest gets to exit on stdin EOF before wsl.exe is killed. */
export const WSL_CHANNEL_CLOSE_GRACE_MS = 2_000

// wsl.exe children inside their close grace, each settled once it leaves; main's quit kills its own.
const closingChildren = new Map<ChildProcessWithoutNullStreams, PromiseWithResolvers<void>>()

function leaveCloseGrace(child: ChildProcessWithoutNullStreams): boolean {
  const closing = closingChildren.get(child)
  closingChildren.delete(child)
  closing?.resolve()
  return closing !== undefined
}

/** App quit: no grace left, so a guest still running after close must not keep wsl.exe up. */
export function killWslChannelsInCloseGrace(): void {
  for (const [child, closing] of closingChildren) {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill()
    }
    closing.resolve()
  }
  closingChildren.clear()
}

/** A process exit kills its non-detached children, so it first lets closing wsl.exe sessions end or time out. */
export async function waitForWslProcessesInCloseGrace(): Promise<void> {
  await Promise.all([...closingChildren.values()].map((closing) => closing.promise))
}

/** End a wsl.exe child's stdin and kill it only if its guest has not exited within the grace. */
export function closeWslProcessAfterEofGrace(child: ChildProcessWithoutNullStreams): void {
  if (child.exitCode !== null || child.signalCode !== null || closingChildren.has(child)) {
    return
  }
  // EOF first: a guest that exits on its own ends its WSL session; a killed wsl.exe can leave
  // the session behind (a lingering wslhost.exe and Relay), which keeps an idle distro running.
  child.stdin.end()
  closingChildren.set(child, Promise.withResolvers<void>())
  const timer = setTimeout(() => {
    // Quit may already have killed it.
    if (!leaveCloseGrace(child)) {
      return
    }
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGKILL')
    }
  }, WSL_CHANNEL_CLOSE_GRACE_MS)
  timer.unref?.()
  child.once('exit', () => {
    clearTimeout(timer)
    leaveCloseGrace(child)
  })
}
