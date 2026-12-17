import { randomUUID } from 'node:crypto'
import type { WebContents } from 'electron'
import type { Store } from '../persistence/loading-store/store'
import type { LocalFileAccess } from '../../shared/file-access/local-file-access'
import { MEDIA_PREVIEW_SCHEME } from '../../shared/file-preview/media-preview-scheme'
import { isDocumentPreview, type FilePreview } from '../../shared/file-preview/file-preview-kind'
import { abortWhenRendererGone } from '../ipc/renderer-requests/renderer-lifetime-abort'

export type LocalPreviewTarget = {
  filePath: string
  connectionId?: string
  access?: LocalFileAccess
}
export type PreviewGrant = {
  target: LocalPreviewTarget
  store: Store
  preview: FilePreview
  mimeType: string
  senderId: number
  key: string
}
export type PreviewUrl = {
  content: string
  isBinary: true
  mimeType: string
  mediaUrl: string
  // Images and PDFs: the editor's selector for its document viewers, as base64 previews set it.
  isImage?: true
  size?: number
}

export const grants = new Map<string, PreviewGrant>()
const senders = new Map<number, Map<string, string>>()

export type PreviewSender = Pick<WebContents, 'id' | 'on' | 'removeListener'>

export function mintPreviewUrl(
  sender: PreviewSender,
  target: LocalPreviewTarget,
  store: Store,
  preview: FilePreview,
  size?: number
): PreviewUrl {
  const { mimeType } = preview
  let owned = senders.get(sender.id)
  if (!owned) {
    owned = new Map()
    senders.set(sender.id, owned)
    const lifetime = abortWhenRendererGone(sender)
    const entries = owned
    lifetime.signal.addEventListener(
      'abort',
      () => {
        for (const token of entries.values()) {
          grants.delete(token)
        }
        senders.delete(sender.id)
        lifetime.dispose()
      },
      { once: true }
    )
  }
  // A retargeted link re-mints as its new kind, never as the old grant's type.
  const key = JSON.stringify([target, mimeType])
  let token = owned.get(key)
  if (!token || !grants.has(token)) {
    token = randomUUID()
    owned.set(key, token)
    grants.set(token, { target, store, preview, mimeType, senderId: sender.id, key })
  }
  return {
    content: '',
    isBinary: true,
    mimeType,
    mediaUrl: `${MEDIA_PREVIEW_SCHEME}://file/${token}?revision=${randomUUID()}`,
    ...(isDocumentPreview(preview) ? { isImage: true as const } : {}),
    ...(size !== undefined ? { size } : {})
  }
}

/** The grant behind an orca-media URL, only for the renderer that minted it. */
export function previewGrantForSender(
  url: string,
  senderId: number
): { token: string; grant: PreviewGrant } | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  const token =
    parsed.protocol === `${MEDIA_PREVIEW_SCHEME}:` && parsed.hostname === 'file'
      ? parsed.pathname.slice(1)
      : ''
  const grant = grants.get(token)
  return grant && grant.senderId === senderId ? { token, grant } : null
}
