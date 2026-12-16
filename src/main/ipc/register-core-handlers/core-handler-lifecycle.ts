import type {
  AiVaultPrepareSessionResumeArgs,
  AiVaultPrepareSessionResumeResult
} from '../../../shared/ai-vault/resume/ai-vault-resume-preparation'
import type { RendererShutdownCheckpointService } from '../../core-desktop/renderer-shutdown-checkpoint-service'
import type { PluginService } from '../../plugins/plugin-service'

export type CoreHandlerLifecycleOptions = {
  deferHostInitialization?: boolean
  hostInitialization?: Promise<void>
  onBeforeRelaunch?: () => void | Promise<void>
  onRelaunchCommitted?: () => void
  onQuit?: () => void
  rendererCheckpoint?: RendererShutdownCheckpointService
  getAdditionalAiVaultCodexHomePaths?: () => readonly string[]
  prepareAiVaultSessionResume?: (
    args: AiVaultPrepareSessionResumeArgs
  ) => Promise<AiVaultPrepareSessionResumeResult>
  getPluginService?: () => PluginService | null | undefined
  isPluginInitializationInFlight?: () => boolean
  ensurePluginsInitialized?: () => Promise<PluginService | null>
  onPluginsInitialized?: (listener: () => void) => void
}
