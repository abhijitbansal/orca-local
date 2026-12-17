// The file reads a shared bot's home folder allows. Teammates are not admitted in this build, so every
// read is the owner's and needs no confinement after the read; these keep the call shape the file methods share.
import { SHARE_BY_BOT_FOLDER } from '../../../../../shared/bots/bot-share-rpc-methods'
import type { RpcContext } from '../../core'

export const BOT_FOLDER_READ = { permission: 'workspace', share: SHARE_BY_BOT_FOLDER } as const

type FolderReadParams = { worktree: string; relativePath?: string }

export function confinedFolderRead<P extends FolderReadParams, R>(
  read: (params: P, context: RpcContext) => Promise<R>
): (params: P, context: RpcContext) => Promise<R> {
  return read
}

export async function confinedFolderWatch(
  _params: FolderReadParams,
  context: RpcContext,
  emit: (event: unknown) => void
): Promise<{ emit: (event: unknown) => void; signal: AbortSignal | undefined }> {
  return { emit, signal: context.signal }
}
