import { formatAgentImagePath } from './agent-image-paste'
import {
  formatImageDropPasteText,
  hasControlByte,
  isTerminalDropWindowsPathLike
} from '../../../terminal/input/image-path-paste'

/** Escape image paths as terminal drops do; agent TUIs unescape before checking file existence. */
export function agentImagePastePath(agent: string | null | undefined, path: string): string {
  const formatted = formatAgentImagePath(agent, path)
  if (formatted !== path) {
    return formatted
  }
  const targetShell = isTerminalDropWindowsPathLike(path) ? 'windows' : 'posix'
  const pasted = formatImageDropPasteText(path, targetShell)
  if (pasted !== null) {
    return pasted
  }
  // A name no shell quoting keeps literal still reaches the agent quoted, never raw before its Enter.
  return targetShell === 'windows' && !hasControlByte(path) ? `"${path.replace(/"/g, '""')}"` : path
}
