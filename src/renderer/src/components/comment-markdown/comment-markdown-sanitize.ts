import { defaultUrlTransform, type Options as MarkdownOptions } from 'react-markdown'
import { jiraImageReference } from '../../../../shared/jira/jira-attachment-image'

export function isTrustedCompactImageSrc(src: string | undefined): src is string {
  if (!src) {
    return false
  }
  const normalized = src.trim().toLowerCase()
  return (
    jiraImageReference(src) !== null ||
    normalized.startsWith('blob:') ||
    /^data:image\/(?:png|jpe?g|gif|webp);base64,/.test(normalized)
  )
}

/** Resolves the way the packaged file: window does, where a scheme-less //host path opens that computer's share. */
function namesFileShare(src: string): boolean {
  try {
    const resolved = new URL(src, 'file:///')
    return (
      resolved.protocol === 'file:' &&
      (resolved.hostname !== '' || resolved.pathname.startsWith('//'))
    )
  } catch {
    return true
  }
}

type UrlTransform = NonNullable<MarkdownOptions['urlTransform']>

export const commentMarkdownUrlTransform: UrlTransform = (value, key, node) => {
  if (key === 'src' && node?.tagName === 'img' && isTrustedCompactImageSrc(value)) {
    return value
  }
  if (key === 'src' && namesFileShare(value)) {
    return ''
  }
  return defaultUrlTransform(value)
}
