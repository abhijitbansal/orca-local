/** Content Security Policies for inline native-chat visuals.
 * Network: none. Scripts, styles, fonts and images must be inline, data: or blob:; nothing may fetch, open
 * sockets, frame, or submit. Upstream admits public CDNs; this local-only fork does not.
 * Pages with host-resolved local images also restrict scripts to the host's own per-document bootstrap nonce
 * so author scripts, javascript: URLs, and nested srcdoc frames cannot execute. */

export const NATIVE_CHAT_VISUAL_CDN_ORIGINS: readonly string[] = []

const SCRIPT_SOURCES = "'unsafe-inline' data: blob:"
const STYLE_SOURCES = "'unsafe-inline' data: blob:"
const MEDIA_SOURCES = 'data: blob:'
const NONCE_PATTERN = /^[A-Za-z0-9+/=_-]{16,128}$/

function policyWithoutBase(options: {
  allowAuthorScripts: boolean
  scriptNonce?: string
}): string[] {
  const scriptSrc = options.allowAuthorScripts
    ? SCRIPT_SOURCES
    : options.scriptNonce && NONCE_PATTERN.test(options.scriptNonce)
      ? `'nonce-${options.scriptNonce}'`
      : "'none'"
  return [
    "default-src 'none'",
    `script-src ${scriptSrc}`,
    `style-src ${STYLE_SOURCES}`,
    `font-src ${MEDIA_SOURCES}`,
    `img-src ${MEDIA_SOURCES}`,
    "connect-src 'none'",
    "frame-src 'none'",
    "child-src 'none'",
    "worker-src 'none'",
    "object-src 'none'",
    "media-src 'none'",
    "manifest-src 'none'",
    "form-action 'none'"
  ]
}

export const NATIVE_CHAT_VISUAL_CSP = [
  ...policyWithoutBase({ allowAuthorScripts: true }),
  "base-uri 'none'"
].join('; ')

/** Policy for visuals carrying host-resolved local images: only the bootstrap nonce may execute. */
export function nativeChatVisualIsolatedCsp(scriptNonce?: string): string {
  return [...policyWithoutBase({ allowAuthorScripts: false, scriptNonce }), "base-uri 'none'"].join(
    '; '
  )
}

/** Mobile URL-less visual hosts must admit about: bases so inherited CSP permits the child’s about:srcdoc base.
 * The child’s own policy then rejects every other base; CSP cannot name that exact URL. */
export const NATIVE_CHAT_VISUAL_HOST_CSP = [
  ...policyWithoutBase({ allowAuthorScripts: true }),
  'base-uri about:'
].join('; ')
