import { ipcMain } from 'electron'
import type { RateLimitService } from '../rate-limits/service/rate-limit-service'
import type { RateLimitRuntimeTarget } from '../../shared/agent-usage/rate-limits/rate-limit-types'
import type { CodexAccountService } from '../codex-accounts/service'
import type { GlobalSettings } from '../../shared/settings/global-settings-types'
import type { IpcHandleRegistrar } from './lazy-ipc-handle-group'

// Local-only: only the per-target Claude/Codex reads exist. The extra parameters keep the
// lazy registrar's call shape stable; no provider-API polling or reset-credit handlers register.
export function registerRateLimitHandlers(
  rateLimits: RateLimitService,
  _codexAccounts: CodexAccountService,
  _getSettings: () => GlobalSettings,
  ipc: IpcHandleRegistrar = ipcMain
): void {
  ipc.handle('rateLimits:get', () => rateLimits.getState())
  ipc.handle('rateLimits:refreshCodexForTarget', (_event, target: RateLimitRuntimeTarget) =>
    rateLimits.refreshCodexForTarget(target)
  )
  ipc.handle('rateLimits:refreshClaudeForTarget', (_event, target: RateLimitRuntimeTarget) =>
    rateLimits.refreshClaudeForTarget(target)
  )
}
