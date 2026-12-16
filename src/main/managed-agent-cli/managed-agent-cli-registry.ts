// Local-only stub: Orca never downloads its own copy of an agent CLI, so only the user's installs
// exist. The Codex app's bundled CLI, already on this computer, stays a PATH fallback.
import { delimiter } from 'node:path'
import { readInheritedPath } from '../ipc/pty/host-env/path'
import { resolvePathEnvKey } from '../pty/environment/windows-path-segment-merge'
import {
  normalizePathDir,
  peekCachedCodexAppBinDirectory
} from '../../shared/shell/command-resolution/codex-app-launcher'

export const MANAGED_AGENT_CLI_IDS = [
  'claude',
  'codex',
  'opencode',
  'opencode2',
  'cursor',
  'copilot',
  'grok',
  'kimi',
  'omp'
] as const
export type ManagedAgentCliId = (typeof MANAGED_AGENT_CLI_IDS)[number]

export function isManagedAgentCli(_agent: string): _agent is ManagedAgentCliId {
  return false
}

export function launchReleasesPending(): Promise<void> | null {
  return null
}

export function managedAgentCommandFor(_agent: string): string | null {
  return null
}

export function installedManagedAgentCommand(_agent: ManagedAgentCliId): string | null {
  return null
}

export function installedManagedAgentVersion(_agent: ManagedAgentCliId): string | null {
  return null
}

export function managedAgentCommand(_agent: ManagedAgentCliId): string | null {
  return null
}

type AppendAgentFallbackDirsOptions = {
  includeCodexAppFallback?: boolean
}

/** Last on PATH, so sign-in commands and CLI tabs reach fallback launchers without shadowing existing CLIs. */
export function appendAgentFallbackDirsToChildPath(
  env: Record<string, string>,
  platform: NodeJS.Platform = process.platform,
  options: AppendAgentFallbackDirsOptions = {}
): void {
  delete env.ORCA_MANAGED_AGENT_PATH
  const folders: string[] = []
  if (
    options.includeCodexAppFallback !== false &&
    (platform === 'darwin' || platform === 'win32')
  ) {
    const rawHome = platform === 'win32' ? (env.USERPROFILE ?? env.HOME) : env.HOME
    const homePath = rawHome?.trim() || undefined
    const codexAppBin = peekCachedCodexAppBinDirectory(platform, homePath)
    if (codexAppBin) {
      folders.push(codexAppBin)
    }
  }
  if (folders.length === 0) {
    return
  }
  const key = resolvePathEnvKey(env, platform)
  const separator = platform === 'win32' ? ';' : delimiter
  const entries = readInheritedPath(env, platform).split(separator).filter(Boolean)
  const existingKeys = new Set(entries.map((entry) => normalizePathDir(entry, platform)))
  const missing = folders.filter((folder) => !existingKeys.has(normalizePathDir(folder, platform)))
  if (missing.length > 0) {
    env[key] = [...entries, ...missing].join(separator)
  }
  // Startup files re-add these fallbacks after a login profile rebuilds PATH.
  env.ORCA_MANAGED_AGENT_PATH = folders.join(separator)
}
