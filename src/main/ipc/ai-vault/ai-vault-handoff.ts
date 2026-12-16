import { parseExecutionHostId } from '../../../shared/execution-host/execution-host'
import type {
  AiVaultSessionHandoffArgs,
  AiVaultSessionHandoffResult
} from '../../../shared/ai-vault/contracts/ai-vault-session-handoff'
import { LocalOnlyUnsupportedError } from '../../../shared/local-only-unsupported-error'
import { writeAiVaultSessionHandoffSnapshot } from '../../ai-vault/session-handoff-snapshot'

/** The snapshot is written on the session's own host, where the hand-off agent starts. */
export async function prepareAiVaultSessionHandoff(
  args: AiVaultSessionHandoffArgs
): Promise<AiVaultSessionHandoffResult> {
  const host = parseExecutionHostId(args.executionHostId)
  if (host?.kind === 'ssh') {
    return {}
  }
  if (host?.kind === 'runtime') {
    throw new LocalOnlyUnsupportedError('runtime', 'aiVault.prepareSessionHandoff')
  }
  return writeAiVaultSessionHandoffSnapshot(args)
}
