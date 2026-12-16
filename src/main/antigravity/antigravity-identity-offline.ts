import type { AntigravityCredentialIdentity } from './native-credential-codec'

// Why: naming a login by asking Google would dial out, which this build never does.
export async function lookupIdentityOffline(
  _accessToken: string
): Promise<AntigravityCredentialIdentity> {
  throw new Error(
    'This build does not contact Google, so it cannot identify the signed-in Antigravity account; nothing was saved.'
  )
}
