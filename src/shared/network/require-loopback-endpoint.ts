import { isLoopbackEndpoint } from './loopback-address'

/** Returns `endpoint` when it names this computer; a local-only build opens no other connection here. */
export function requireLoopbackEndpoint(endpoint: string, purpose: string): string {
  if (!isLoopbackEndpoint(endpoint)) {
    throw new Error(`${purpose} must run on this computer in the local-only build.`)
  }
  return endpoint
}
