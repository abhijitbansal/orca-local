import { isDocumentPreview } from '../../shared/file-preview/file-preview-kind'
import { openLocalPreviewGrantFile } from './local-preview-grant-file'
import { previewGrantForSender, type PreviewSender } from './preview-grant-registry'

/** pdf.js asks in 256 KiB chunks but may merge neighbours; the renderer splits anything larger. */
export const PREVIEW_RANGE_READ_MAX_BYTES = 4 * 1024 * 1024

/**
 * A document grant's bytes for the renderer that minted it, keeping orca-media free of fetch/CORS.
 */
export async function readPreviewGrantRange(
  sender: PreviewSender,
  url: string,
  offset: number,
  length: number
): Promise<Uint8Array> {
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(length) ||
    length < 0 ||
    length > PREVIEW_RANGE_READ_MAX_BYTES
  ) {
    throw new Error('Invalid preview range')
  }
  // Per window: its iframes share the id, but only its main frame has the preload API.
  const found = previewGrantForSender(url, sender.id)
  if (!found || !isDocumentPreview(found.grant.preview)) {
    throw new Error('Preview is no longer available')
  }
  const { grant } = found
  if (grant.target.connectionId) {
    throw new Error('Preview is no longer available')
  }
  const { handle, stats } = await openLocalPreviewGrantFile(grant, grant.target, grant.store)
  try {
    const buffer = Buffer.alloc(Math.max(0, Math.min(length, stats.size - offset)))
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, offset)
    return new Uint8Array(buffer.buffer, buffer.byteOffset, bytesRead)
  } finally {
    await handle.close()
  }
}
