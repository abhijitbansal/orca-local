import { isWslDistroNotFoundText } from '../../../shared/terminal/pty/lifecycle/wsl-distro-not-found-output'

export function isWslDistroNotFoundFailure(error: unknown): boolean {
  return error instanceof Error && isWslDistroNotFoundText(error.message)
}
