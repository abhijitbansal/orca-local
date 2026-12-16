import { DOC_PREVIEW_FILE_CHANGED_MESSAGE } from '../../../shared/document-preview/doc-preview-file-access'
import { getDocPreviewGrant, type DocPreviewGrant } from './doc-preview-grant-registry'

/** The range a media response reads first, and its request's cancellation. */
export type DocPreviewMediaRequest = {
  firstRead: { offset: number; length: number }
  signal: AbortSignal
}

/** Reads stop when the request is cancelled or the response closes. */
export function mediaReadLifetime(request: DocPreviewMediaRequest): {
  signal: AbortSignal
  close: () => Promise<void>
} {
  const controller = new AbortController()
  return {
    signal: AbortSignal.any([controller.signal, request.signal]),
    close: async () => controller.abort()
  }
}

/** Byte-range access to one preview file, the shape `createMediaRangeResponse` streams. */
export type DocPreviewMediaSource = {
  size: number
  read: (offset: number, length: number) => Promise<Uint8Array>
  close: () => Promise<void>
}

export function assertGrantLive(grant: DocPreviewGrant): void {
  // Why: a closed preview revokes its grant; stop reading a file nobody will see.
  if (!getDocPreviewGrant(grant.id)) {
    throw new Error('Not found')
  }
}

export type DocPreviewHtmlSource = {
  size: number
  first: Buffer
  read: (offset: number, signal: AbortSignal) => Promise<Uint8Array>
}

export type PagedDocPreviewFile =
  | { bytes: Buffer; mimeType?: string }
  | { html: DocPreviewHtmlSource }

/** A cancelled navigation stops the next read and cancels any in-flight RPC. */
export function streamDocPreviewHtml(
  grant: DocPreviewGrant,
  source: DocPreviewHtmlSource,
  requestSignal: AbortSignal,
  onFailure: () => void
): ReadableStream<Uint8Array> {
  const lifetime = new AbortController()
  const signal = AbortSignal.any([requestSignal, lifetime.signal])
  let offset = 0
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        signal.throwIfAborted()
        const bytes = offset === 0 ? source.first : await source.read(offset, signal)
        signal.throwIfAborted()
        assertGrantLive(grant)
        if (bytes.length === 0 || offset + bytes.length > source.size) {
          throw new Error(DOC_PREVIEW_FILE_CHANGED_MESSAGE)
        }
        controller.enqueue(bytes)
        offset += bytes.length
        if (offset === source.size) {
          controller.close()
        }
      } catch (error) {
        if (!signal.aborted && getDocPreviewGrant(grant.id)) {
          onFailure()
        }
        throw error
      }
    },
    cancel: () => lifetime.abort()
  })
}
