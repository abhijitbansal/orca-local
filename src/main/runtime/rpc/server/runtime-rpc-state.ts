import { randomBytes } from 'node:crypto'
import type { RuntimeTransportMetadata } from '../../../../shared/remote-runtime/bootstrap/runtime-bootstrap'
import type { OrcaRuntimeService } from '../../orca-runtime'
import { RpcDispatcher } from '../dispatcher'
import {
  DEFAULT_LAZY_RPC_METHOD_GROUPS,
  EAGER_RPC_METHODS
} from '../methods/eager-rpc-method-registry'
import type { RpcTransport } from '../transport'
import { eraseRpcMethods, isStreamingMethod } from '../core'
import {
  type RuntimeMetadataOwnershipWatch,
  RUNTIME_METADATA_OWNERSHIP_POLL_MS
} from './runtime-metadata-ownership-watch'
import {
  AGENT_WAIT_LONG_POLL_CAP,
  ASK_LONG_POLL_SHARE,
  BROWSER_HOST_LONG_POLL_SHARE,
  KEEPALIVE_INTERVAL_MS,
  LONG_POLL_CAP,
  SPECIALIZED_LONG_POLL_SHARE
} from './runtime-rpc-long-poll'
import type { OrcaRuntimeRpcServerOptions } from './runtime-rpc-pairing-types'

export class RuntimeRpcState {
  protected readonly runtime: OrcaRuntimeService
  protected readonly dispatcher: RpcDispatcher
  protected readonly streamingMethods: ReadonlySet<string>
  protected readonly userDataPath: string
  protected readonly pid: number
  protected readonly platform: NodeJS.Platform
  protected readonly requirePinnedWsPort: boolean
  protected readonly authToken = randomBytes(24).toString('hex')
  protected readonly keepaliveIntervalMs: number
  protected readonly longPollCap: number
  protected readonly agentWaitLongPollCap: number
  protected readonly metadataOwnershipPollMs: number
  protected readonly askLongPollCap: number
  protected readonly browserHostLongPollCap: number
  protected readonly browserHostLongPollCapPerDevice: number
  protected readonly specializedLongPollCap: number
  protected activeTransports: RpcTransport[] = []
  protected transports: RuntimeTransportMetadata[] = []
  protected metadataOwnershipWatch: RuntimeMetadataOwnershipWatch | null = null
  protected detachPairedServerRows: (() => void) | null = null
  // Count long-running dispatches separately from socket maxConnections (design §§3.1, 7).
  protected activeLongPolls = 0
  protected activeAgentWaitLongPolls = 0
  // Why: subset of activeLongPolls held by orchestration.ask, fenced by askLongPollCap.
  protected activeAskLongPolls = 0
  protected activeBrowserHostLongPolls = 0
  protected readonly activeBrowserHostLongPollsByDevice = new Map<string, number>()

  constructor({
    runtime,
    userDataPath,
    pid = process.pid,
    platform = process.platform,
    requirePinnedWsPort = false,
    keepaliveIntervalMs = KEEPALIVE_INTERVAL_MS,
    longPollCap = LONG_POLL_CAP,
    metadataOwnershipPollMs = RUNTIME_METADATA_OWNERSHIP_POLL_MS,
    methods
  }: OrcaRuntimeRpcServerOptions) {
    this.runtime = runtime
    const registeredMethods = methods ?? EAGER_RPC_METHODS
    const lazyGroups = methods ? [] : DEFAULT_LAZY_RPC_METHOD_GROUPS
    this.dispatcher = new RpcDispatcher({ runtime, methods: registeredMethods, lazyGroups })
    // By declaration, so every subscription, current or future, is classified the same way.
    this.streamingMethods = new Set([
      ...eraseRpcMethods(registeredMethods)
        .filter(isStreamingMethod)
        .map((method) => method.name),
      ...lazyGroups.flatMap((group) => group.streamingNames ?? [])
    ])
    this.userDataPath = userDataPath
    this.pid = pid
    this.platform = platform
    this.requirePinnedWsPort = requirePinnedWsPort
    this.keepaliveIntervalMs = keepaliveIntervalMs
    this.longPollCap = longPollCap
    this.agentWaitLongPollCap = AGENT_WAIT_LONG_POLL_CAP
    this.metadataOwnershipPollMs = metadataOwnershipPollMs
    // Derive reservation from any caller-selected cap; do not make it independently configurable.
    this.askLongPollCap = Math.max(1, Math.floor(longPollCap * ASK_LONG_POLL_SHARE))
    this.browserHostLongPollCap = Math.max(
      1,
      Math.floor(longPollCap * BROWSER_HOST_LONG_POLL_SHARE)
    )
    this.browserHostLongPollCapPerDevice = Math.max(1, Math.floor(this.browserHostLongPollCap / 2))
    this.specializedLongPollCap = Math.max(1, Math.floor(longPollCap * SPECIALIZED_LONG_POLL_SHARE))
    this.runtime.configureNotificationDismissalStore(userDataPath)
  }
}
