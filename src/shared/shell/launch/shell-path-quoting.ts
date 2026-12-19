import { quotePosixShellUnlessPlain } from './shell-argument-quoting'

// Backticks, `$(`/`${`/`$[` expansions, bash history `!word`, and `"` plus PowerShell's curly double quotes (which also close a "..." string).
const WINDOWS_DOUBLE_QUOTE_LIVE_RE = /[`"“”„]|\$[({[]|![^\s=(]/

// Quote for the receiving shell, not client OS; Windows-to-Linux SSH drops need POSIX escaping.
// Returns null when no quoting keeps the path literal in the target shell.
export function shellEscapePath(path: string, targetShell: 'posix' | 'windows'): string | null {
  if (targetShell === 'windows') {
    if (/^[a-zA-Z0-9_./@:\\-]+$/.test(path)) {
      return path
    }
    // The pane may run cmd, PowerShell or Git Bash; only cmd keeps these literal inside double quotes.
    return WINDOWS_DOUBLE_QUOTE_LIVE_RE.test(path) ? null : `"${path}"`
  }

  return quotePosixShellUnlessPlain(path)
}
