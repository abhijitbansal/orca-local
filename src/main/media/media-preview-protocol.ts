import { protocol } from 'electron'
import type { Store } from '../persistence/loading-store/store'
import { MEDIA_PREVIEW_SCHEME } from '../../shared/file-preview/media-preview-scheme'
import {
  filePreviewForPath,
  isDocumentPreview,
  streamsPreviewByRange,
  type FilePreview
} from '../../shared/file-preview/file-preview-kind'
import { assertLocalPreviewRasterHeader } from './preview-raster-header-check'
import { openLocalPreviewGrantFile } from './local-preview-grant-file'
import type { RemoteFilePreviewAddress } from '../../shared/file-preview/remote-file-preview-address'
import { LocalOnlyUnsupportedError } from '../../shared/local-only-unsupported-error'
import { resolveLocalFileRequestPath } from '../ipc/filesystem/access/local-file-access-resolution'
import { openLocalRegularFile } from '../filesystem/local-file-io/local-regular-file-read'
import { abortWhenRendererGone } from '../ipc/renderer-requests/renderer-lifetime-abort'
import { createMediaRangeResponse } from './media-range-response'
import {
  grants,
  mintPreviewUrl,
  type LocalPreviewTarget,
  type PreviewSender,
  type PreviewUrl
} from './preview-grant-registry'

export const MEDIA_PREVIEW_CUSTOM_SCHEME: Electron.CustomScheme = {
  scheme: MEDIA_PREVIEW_SCHEME,
  // No fetch or CORS: only <img>/<video>/<audio> elements load these URLs; PDF ranges go over IPC.
  privileges: { standard: true, secure: true, stream: true }
}

/**
 * A local file as an `orca-media://` URL its viewer reads by range: audio and video always,
 * images and PDFs only for a viewer that asks (`documents`); other callers keep base64.
 */
export async function readLocalFilePreview(
  event: { sender: PreviewSender },
  target: LocalPreviewTarget,
  store: Store,
  options: { documents: boolean }
): Promise<PreviewUrl | null> {
  const named = filePreviewForPath(target.filePath)
  if (!named) {
    return null
  }
  if (streamsPreviewByRange(named)) {
    return mintPreviewUrl(event.sender, target, store, named)
  }
  if (!options.documents || target.connectionId) {
    return null
  }
  const lifetime = abortWhenRendererGone(event.sender)
  let preview: FilePreview
  let size: number
  try {
    const filePath = await resolveLocalFileRequestPath(target.filePath, target.access, store)
    // Classify the target, not the link: `shot.png -> drawing.svg` is an SVG, and base64 says so.
    const resolved = filePreviewForPath(filePath)
    if (!resolved || !isDocumentPreview(resolved)) {
      return null
    }
    preview = resolved
    const { handle, stats } = await openLocalRegularFile(filePath)
    try {
      await assertLocalPreviewRasterHeader(preview, handle, stats.size)
    } finally {
      await handle.close()
    }
    size = stats.size
    // A renderer gone mid-mint would leave a grant no teardown ever drops.
    lifetime.signal.throwIfAborted()
  } finally {
    lifetime.dispose()
  }
  return mintPreviewUrl(event.sender, target, store, preview, size)
}

/** A paired runtime's file has no preview in this build: runtimes are unsupported. */
export async function grantRemoteFilePreview(
  _event: { sender: PreviewSender },
  _address: RemoteFilePreviewAddress,
  _store: Store
): Promise<PreviewUrl | null> {
  throw new LocalOnlyUnsupportedError('runtime', 'files.grantPreview')
}

export async function handleMediaPreviewRequest(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const token = url.hostname === 'file' ? url.pathname.slice(1) : ''
  const grant = grants.get(token)
  if (!grant) {
    return new Response(null, { status: 404 })
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405 })
  }
  const { target, store, mimeType } = grant
  try {
    // This process cannot serve SSH filesystems.
    if (target.connectionId) {
      return new Response(null, { status: 404 })
    }
    const { handle, stats } = await openLocalPreviewGrantFile(grant, target, store)
    try {
      // The file can change after mint; check the handle this response serves.
      await assertLocalPreviewRasterHeader(grant.preview, handle, stats.size)
    } catch (error) {
      await handle.close()
      throw error
    }
    return await createMediaRangeResponse(request, mimeType, {
      size: stats.size,
      read: async (offset, length) => {
        const buffer = Buffer.alloc(length)
        const { bytesRead } = await handle.read(buffer, 0, length, offset)
        return buffer.subarray(0, bytesRead)
      },
      close: () => handle.close()
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}

export function installMediaPreviewProtocolHandler(): void {
  protocol.handle(MEDIA_PREVIEW_SCHEME, handleMediaPreviewRequest)
}
