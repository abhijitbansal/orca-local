import type {
  McpAppCsp,
  McpAppSnapshot
} from '../../../../../shared/native-chat/mcp-apps/native-chat-mcp-app'

const LOOPBACK_HOST = /^(?:localhost|.*\.localhost|127(?:\.\d+){3})$/i
const WEB_SCHEMES = new Set(['http:', 'https:', 'ws:', 'wss:'])

// Re-emits scheme and host only, so an entry's path or trailing text can never add CSP directives.
function loopbackOrigin(domain: string): string | null {
  const wildcard = domain.includes('://*.')
  let url: URL
  try {
    url = new URL(domain.replace('://*.', '://'))
  } catch {
    return null
  }
  if (!WEB_SCHEMES.has(url.protocol) || url.username || url.password) {
    return null
  }
  if (!LOOPBACK_HOST.test(url.hostname)) {
    return null
  }
  return `${url.protocol}//${wildcard ? '*.' : ''}${url.host}`
}

function loopbackOnly(domains: string[] | undefined): string[] | undefined {
  const kept = (domains ?? []).flatMap((domain) => loopbackOrigin(domain) ?? [])
  return kept.length > 0 ? kept : undefined
}

/** The app's declared origins that stay on this computer. A server's own CSP never widens the frame
 *  to a remote host: the page may reach loopback services and nothing else. */
export function loopbackOnlyMcpAppCsp(csp: McpAppCsp | undefined): McpAppCsp | undefined {
  if (!csp) {
    return undefined
  }
  const connectDomains = loopbackOnly(csp.connectDomains)
  const resourceDomains = loopbackOnly(csp.resourceDomains)
  const baseUriDomains = loopbackOnly(csp.baseUriDomains)
  if (!connectDomains && !resourceDomains && !baseUriDomains) {
    return undefined
  }
  return {
    ...(connectDomains ? { connectDomains } : {}),
    ...(resourceDomains ? { resourceDomains } : {}),
    ...(baseUriDomains ? { baseUriDomains } : {})
  }
}

export function loopbackOnlyMcpAppSnapshot(snapshot: McpAppSnapshot): McpAppSnapshot {
  const { csp, ...rest } = snapshot
  const kept = loopbackOnlyMcpAppCsp(csp)
  return kept ? { ...rest, csp: kept } : rest
}
