// Saving, clearing and reporting the Gemini API key Orca's Antigravity chat uses on this host.
// Local-only: the key is stored sealed on this computer and never sent to Google for a check.

import type { AntigravityChatApiKeyStatus } from '../../../../../shared/rpc-contract/accounts/antigravity-accounts-params'
import {
  clearAntigravityChatApiKey,
  hasAntigravityChatApiKey,
  saveAntigravityChatApiKey
} from '../../../../antigravity/antigravity-chat-api-key-store'
import { envHasGeminiApiKey } from '../../../../antigravity/antigravity-chat-credential'

export async function readAntigravityChatApiKeyStatus(
  launchEnv: () => Promise<Readonly<Record<string, string>>>
): Promise<AntigravityChatApiKeyStatus> {
  const [saved, env] = await Promise.all([hasAntigravityChatApiKey(), launchEnv()])
  return { saved, inEnvironment: envHasGeminiApiKey(env) }
}

export { clearAntigravityChatApiKey, saveAntigravityChatApiKey as storeAntigravityChatApiKey }
