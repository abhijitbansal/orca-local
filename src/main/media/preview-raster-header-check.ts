import type { FileHandle } from 'node:fs/promises'
import type { FilePreview } from '../../shared/file-preview/file-preview-kind'
import { rasterImageExceedsPreviewLimits } from '../../shared/file-preview/raster-image-prefix-limits'
import { RASTER_IMAGE_PREVIEW_TOO_LARGE_ERROR } from '../../shared/file-preview/raster-image-preview-limits'
import { MAX_PREVIEWABLE_BINARY_SIZE } from '../filesystem/local-file-io/filesystem-file-content-inspection'
import { fileTooLargeError } from '../filesystem/local-file-io/local-regular-file-read'

/** A URL preview keeps the base64 path's guard: an image whose header proves it oversized never reaches the decoder. */
export async function assertPreviewableRasterHeader(
  preview: FilePreview,
  readPrefix: (bytes: number) => Promise<Uint8Array>,
  size: number
): Promise<void> {
  if (preview.kind !== 'image') {
    return
  }
  // An <img> decodes the whole file, so images keep the base64 path's size cap; PDFs load by range.
  if (size > MAX_PREVIEWABLE_BINARY_SIZE) {
    throw fileTooLargeError(size, MAX_PREVIEWABLE_BINARY_SIZE)
  }
  if (await rasterImageExceedsPreviewLimits(readPrefix, preview.mimeType)) {
    throw new Error(RASTER_IMAGE_PREVIEW_TOO_LARGE_ERROR)
  }
}

/** A local file's first bytes for the check, read from the handle that serves it. */
export function localPrefixReader(handle: FileHandle, size: number) {
  return async (bytes: number): Promise<Uint8Array> => {
    const buffer = Buffer.alloc(Math.min(bytes, size))
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0)
    return buffer.subarray(0, bytesRead)
  }
}

/** The check against a local file, read from the handle that serves it. */
export function assertLocalPreviewRasterHeader(
  preview: FilePreview,
  handle: FileHandle,
  size: number
): Promise<void> {
  return assertPreviewableRasterHeader(preview, localPrefixReader(handle, size), size)
}
