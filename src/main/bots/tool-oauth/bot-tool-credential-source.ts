// What the relay asks for each call: the real address and headers for one bot credential, from saved
// headers or a source Orca fills. A sign-in an earlier Orca saved is never used or refreshed here.
import { createHash } from 'node:crypto'
import { botToolCredentialsReader, type BotToolCredential } from '../bot-tool-credentials'
import { botToolUrlOf } from '../bot-tools-path'

export type BotToolCredentialRequest = {
  /** The runtime host whose store holds it; v1 has only this computer's, `local`. */
  host: 'local'
  folder: string
  credentialId: string
  /** The bearer the app refused with a 401. Never set in this build: it keeps no sign-in to renew. */
  rejected?: string
  /** The agent hung up or the call was cut: stop waiting (a shared refresh keeps running). */
  signal: AbortSignal
}

export type BotToolCredentialAnswer =
  | {
      kind: 'ready'
      url: string
      headers: Record<string, string>
      /**
       * Which upstream session this call belongs to. A sign-in's stays the same across token
       * refreshes and changes when it's replaced or signed out; saved headers change it on any edit.
       */
      session: string
      /** Never set in this build: Orca's own sign-in is gone, so no token is passed back. */
      bearer?: string
    }
  /** A tool Orca signs in to with no sign-in a call can use: answer "sign in", never a 401. */
  | { kind: 'sign-in-needed' }
  /** Its key isn't set up here, or the app's token server didn't answer: try again later. */
  | { kind: 'unavailable' }
  /** Its tools file names it and an entry is stored, but it doesn't open on this computer. */
  | { kind: 'unreadable' }
  /** Its tools file names it, but nothing is stored under its id on this computer. */
  | { kind: 'lost' }
  /** The tools file has no such credential. */
  | { kind: 'missing' }

export type BotToolCredentialSource = (
  request: BotToolCredentialRequest
) => Promise<BotToolCredentialAnswer>

/** Headers a credential's source adds per request, such as a hub's current key; null when it has none. */
export type BotToolHeaderSource = (
  credential: BotToolCredential
) => Record<string, string> | null | Promise<Record<string, string> | null>

const digest = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex')

export function botToolCredentialSource(
  headerSources: Readonly<Record<string, BotToolHeaderSource>> = {}
): BotToolCredentialSource {
  return async (request) => {
    // The store opens only entries sealed for this folder and id; the address must also be the tool's.
    const toolUrl = await botToolUrlOf(request.folder, request.credentialId)
    const stored = botToolCredentialsReader(request.folder)
    const signIn = stored.oauth(request.credentialId)
    if (signIn && signIn.url !== toolUrl) {
      return { kind: 'missing' }
    }
    if (signIn) {
      // Its saved token stays on disk: this build neither sends nor renews it.
      return { kind: 'sign-in-needed' }
    }
    const credential = stored.credential(request.credentialId)
    if (!credential && toolUrl !== null && stored.unreadable(request.credentialId)) {
      // A reset keychain or a copied home folder: its row asks to sign in or enter the key again.
      return { kind: 'unreadable' }
    }
    if (!credential && toolUrl !== null && !stored.has(request.credentialId)) {
      return { kind: 'lost' }
    }
    if (!credential || credential.url !== toolUrl) {
      return { kind: 'missing' }
    }
    let sourced: Record<string, string> | null = {}
    if (credential.source) {
      try {
        sourced = (await headerSources[credential.source]?.(credential)) ?? null
      } catch {
        sourced = null
      }
    }
    if (!sourced) {
      return { kind: 'unavailable' }
    }
    const headers = { ...credential.headers, ...sourced }
    return {
      kind: 'ready',
      url: credential.url,
      headers,
      session: digest([credential.url, Object.entries(headers).sort()])
    }
  }
}
