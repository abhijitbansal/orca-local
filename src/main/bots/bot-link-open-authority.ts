import type { BotLinkOpenTarget } from '../../shared/bots/bot-link-open-target'
import type { OrcaRuntimeService } from '../runtime/orca-runtime'
import { InvalidArgumentError } from '../runtime/rpc/core'

type AuthorityRuntime = Pick<OrcaRuntimeService, 'bots' | 'getOrchestrationDb'>

/**
 * Run without an await immediately before publishing/selecting the caller's exact chat. A link opens
 * only a chat an external conversation is linked to; this build links none, so every guard is refused.
 */
export function assertBotLinkOpenAuthority(
  _runtime: AuthorityRuntime,
  _guard: BotLinkOpenTarget,
  _actual: { sessionId: string; worktreeId: string }
): void {
  throw new InvalidArgumentError('bot_link_target_changed')
}
