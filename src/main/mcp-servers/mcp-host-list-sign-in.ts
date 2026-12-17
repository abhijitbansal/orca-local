// Telling clients when a saved sign-in in the host's list changes what its row shows. This build
// never signs in to, refreshes or revokes a server's sign-in, so only a store change fires it.
import { resolve } from 'node:path'
import {
  onBotToolSignInChanged,
  type BotToolSignInChangeMeta
} from '../bots/bot-tool-sign-in-changed'
import { mcpHostListFolder } from './mcp-host-list-folder'

/** Calls `changed` when a sign-in in the host's list changes what its row shows. */
export function onMcpHostListSignInChanged(
  changed: (meta?: BotToolSignInChangeMeta) => void
): () => void {
  return onBotToolSignInChanged((folder, meta) => {
    if (folder === resolve(mcpHostListFolder())) {
      changed(meta)
    }
  })
}
