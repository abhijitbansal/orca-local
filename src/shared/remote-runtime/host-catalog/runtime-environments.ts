// Inert types: nothing can create or load a remote runtime environment in this build.
type RuntimeAccessEndpoint = {
  id: string
  kind: 'websocket'
  label: string
  endpoint: string
  deviceToken: string
  publicKeyB64: string
}

export type PublicRuntimeAccessEndpoint = Omit<
  RuntimeAccessEndpoint,
  'deviceToken' | 'publicKeyB64'
>

export type RuntimeEnvironmentSource = 'manual' | 'ephemeral-vm'

export type KnownRuntimeEnvironment = {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  pairingRevision?: number
  pairedDeviceId?: string
  lastUsedAt: number | null
  runtimeId: string | null
  source?: RuntimeEnvironmentSource
  connectionDependency?: 'ssh-tunnel'
  endpoints: RuntimeAccessEndpoint[]
  preferredEndpointId: string
}

export type PublicKnownRuntimeEnvironment = Omit<KnownRuntimeEnvironment, 'endpoints'> & {
  endpoints: PublicRuntimeAccessEndpoint[]
  // Local-only: orcad deployments are removed, so this is never set; kept for structural callers.
  orcadDeployment?: undefined
}

export function redactRuntimeEnvironment(
  environment: KnownRuntimeEnvironment
): PublicKnownRuntimeEnvironment {
  return {
    ...environment,
    endpoints: environment.endpoints.map(
      ({ deviceToken: _deviceToken, publicKeyB64: _key, ...rest }) => rest
    )
  }
}

export type RuntimeEnvironmentStore = { version: 1; environments: KnownRuntimeEnvironment[] }

export function isEphemeralVmRuntimeEnvironment(
  environment: Pick<PublicKnownRuntimeEnvironment, 'source'>
): boolean {
  return environment.source === 'ephemeral-vm'
}

export function isUserManagedRuntimeEnvironment(
  environment: Pick<PublicKnownRuntimeEnvironment, 'source'>
): boolean {
  return !isEphemeralVmRuntimeEnvironment(environment)
}
