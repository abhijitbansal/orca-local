// Main-process telemetry transport: one local NDJSON sink, one `track()` entry that every
// event (main + IPC) funnels through. The ordering inside `track()` — shutdown gate, burst cap,
// consent, validator, write — MUST be preserved: burst cap runs before consent so a compromised
// opted-out renderer can't force a settings read per event. Nothing here opens a socket: the sink
// appends to `<userData>/logs/telemetry.ndjson` (rotated by local-file-sink) and no code reads it back.

import { randomUUID } from 'node:crypto'
import type * as events from '../../shared/telemetry/telemetry-event-classification'
import type { OptInVia } from '../../shared/telemetry/schemas/telemetry-property-schemas'
import type { Store } from '../persistence/loading-store/store'
import type { GlobalSettings } from '../../shared/settings/global-settings-types'
import { arch as osArch, platform as osPlatform, release as osRelease } from 'node:os'
import { join } from 'node:path'
import { getAppEnvironment, hasAppEnvironment } from '../../shared/app-lifecycle/app-environment'
import { createLocalFileSink, type LocalFileSink } from '../observability/local-file-sink'
import { consumeBurstToken, resetBurstCapsForSession } from './burst-cap'
import {
  noteTelemetryEventQueued,
  resetEventSamplingForSession,
  telemetryEventSampleRate
} from './event-sampling'
import * as protectedMilestones from './protected-milestones'
import { experimentCohortProps } from './experiment-cohort-props'
import { getCohortAtEmit } from './cohort-classifier'
import { resolveConsent, recordSharingAtLaunch, telemetryWithOptIn } from './consent'
import { flushPickerAccepts, rollUpPickerAccept } from './picker-accept-rollup'
import {
  resolveTrackedDashboardActive,
  saveDashboardActiveDay,
  shouldSkipPersistedDashboardActiveDay,
  trackedDashboardActiveDays
} from './agent-dashboard-active-days'
import { commonPropsSchema, validate } from './validator'
import { mergeAppOpenedProps, withAppOpenedSigningProvider } from './signing-provider'

export const TELEMETRY_FILE_NAME = 'telemetry.ndjson'
export const TELEMETRY_RECORD_TYPE = 'telemetry-event'

// Module-level singletons — one Store / process / telemetry session.
let sink: LocalFileSink | null = null
let sessionId: string | null = null
let commonProps: events.CommonProps | null = null
let shuttingDown = false
let storeRef: Store | null = null

const telemetryAdmissionListeners = new Set<() => void>()

// First-launch `app_opened` gate: no events are written until the banner resolves; keep mark+emit atomic.
let appOpenedTrackedThisSession = false

export function getTelemetryFilePath(): string {
  return join(getAppEnvironment().getPath('userData'), 'logs', TELEMETRY_FILE_NAME)
}

function buildCommonProps(installId: string, sid: string): events.CommonProps {
  // Don't truncate here; the validator's `.max(64)` is authoritative, so an over-long string drops rather than being silently masked.
  return {
    app_version: getAppEnvironment().getVersion(),
    platform: osPlatform(),
    arch: osArch(),
    os_release: osRelease(),
    install_id: installId,
    session_id: sid,
    orca_channel: 'local'
  }
}

export function initTelemetry(store: Store): void {
  // Set unconditionally so `setOptIn` can persist opt-out to disk even when the sink never opens.
  storeRef = store
  resetBurstCapsForSession()
  resetEventSamplingForSession()
  shuttingDown = false
  // Reset banner/app-open gating each launch, not once per install.
  appOpenedTrackedThisSession = false
  trackedDashboardActiveDays.clear()
  protectedMilestones.bindSession(store, enqueueCapture, isTelemetryEnabled)
  recordSharingAtLaunch(store)

  // Why: vitest and plain-node entries have no AppEnvironment; there is no userData dir to write under.
  if (!hasAppEnvironment()) {
    return
  }
  const settings = store.getSettings()
  const installId = settings.telemetry?.installId
  if (!installId) {
    // Migration guarantees installId; if missing, don't write with an absent distinct_id.
    console.warn('[telemetry] installId missing after migration; skipping sink init')
    return
  }

  sessionId = randomUUID()
  commonProps = buildCommonProps(installId, sessionId)

  // Cohort props are local settings reads that ride along on every record.
  Object.assign(commonProps, experimentCohortProps(store))

  // Fail-closed: a bad `install_id` (e.g. empty from a migration bug) would collapse all events into one distinct_id.
  // Validated once here, not per `track()`: `commonProps` is a session-lifetime singleton.
  const parsedCommon = commonPropsSchema.safeParse(commonProps)
  if (!parsedCommon.success) {
    console.warn('[telemetry] common props failed schema validation; skipping sink init')
    commonProps = null
    return
  }

  try {
    sink = createLocalFileSink({ filePath: getTelemetryFilePath() })
  } catch (err) {
    // Telemetry must never block startup; a read-only userData just means no local record.
    console.warn('[telemetry] could not open local telemetry sink (ignored):', err)
    sink = null
  }
  telemetryAdmissionListeners.forEach((listener) => listener())
}

export const isTelemetryInitialized = (): boolean => storeRef !== null

export const telemetrySettings = (): GlobalSettings['telemetry'] | undefined =>
  storeRef?.getSettings().telemetry

/** Lets producers avoid preparing usage payloads when nothing would be written. */
export function isTelemetryEnabled(): boolean {
  return (
    !shuttingDown &&
    sink !== null &&
    commonProps !== null &&
    storeRef !== null &&
    resolveConsent(storeRef.getSettings()).effective === 'enabled'
  )
}

export function onTelemetryAvailable(listener: () => void): () => void {
  telemetryAdmissionListeners.add(listener)
  return () => telemetryAdmissionListeners.delete(listener)
}

function writeRecord(
  client: LocalFileSink,
  common: events.CommonProps,
  name: events.EventName,
  props: Readonly<Record<string, unknown>>
): void {
  client.push({
    type: TELEMETRY_RECORD_TYPE,
    event: name,
    distinct_id: common.install_id,
    timestamp: new Date().toISOString(),
    properties: { ...common, ...props }
  })
}

export function track<N extends events.EventName>(name: N, props: events.EventProps<N>): boolean {
  // (1) Shutdown gate: late IPC arrivals must not enqueue against a closing sink.
  if (shuttingDown || !sink || !commonProps || !storeRef) {
    return false
  }

  const now = Date.now()
  const sampleRate = telemetryEventSampleRate(name, props, now, telemetrySettings)
  const sampledOut = sampleRate < 1 && Math.random() >= sampleRate
  // Milestones derive from every observation, so sampling and budgets cannot hide them.
  const milestoneDay = protectedMilestones.observationDay(name)
  if (sampledOut && milestoneDay === null) {
    return false
  }

  const dashboardActive = resolveTrackedDashboardActive(name, props, now)
  // Drop repeat observations before they can exhaust the session-wide event budget.
  if (dashboardActive?.alreadyTracked) {
    return false
  }

  // (2) Burst cap before consent: the O(1) cap drops floods before the costly settings read, so a compromised opted-out renderer can't burn CPU.
  const withinBudget = !sampledOut && consumeBurstToken(name)
  if (!withinBudget && milestoneDay === null) {
    return false
  }

  // (3) Consent resolve — reads live settings every call so it can't drift from persisted state / env-var precedence.
  const settings = storeRef.getSettings()
  const consent = resolveConsent(settings)
  if (consent.effective !== 'enabled') {
    return false
  }

  // (4) Validator — single enforcement point for schema, enum, key set, and length caps.
  const result = validate(name, props)
  if (!result.ok) {
    return false
  }
  if (milestoneDay !== null) {
    protectedMilestones.record(name, result.props, settings, milestoneDay)
  }
  if (!withinBudget) {
    return false
  }
  if (
    dashboardActive &&
    shouldSkipPersistedDashboardActiveDay(settings, dashboardActive.surface, dashboardActive.day)
  ) {
    return false
  }
  const recordProps =
    name === 'app_opened'
      ? mergeAppOpenedProps(result.props, settings)
      : sampleRate < 1
        ? { ...result.props, sample_rate: sampleRate }
        : result.props

  if (name === 'native_chat_picker_item_accepted') {
    return rollUpPickerAccept(result.props, now, storeRef, track)
  }
  // (5) Write.
  enqueueCapture(name, recordProps)
  noteTelemetryEventQueued(name, result.props, now, storeRef)
  if (dashboardActive) {
    saveDashboardActiveDay(storeRef, settings, dashboardActive.surface, dashboardActive.day)
  }
  return true
}

function enqueueCapture(name: events.EventName, props: Readonly<Record<string, unknown>>): void {
  if (!sink || !commonProps) {
    throw new Error('telemetry common props missing')
  }
  writeRecord(sink, commonProps, name, props)
}

export async function setOptIn(via: OptInVia, optedIn: boolean): Promise<void> {
  if (!storeRef) {
    return
  }
  const settings = storeRef.getSettings()
  // Deep-merge opt-in without clobbering installation identity or cohort.
  storeRef.updateSettings(
    { telemetry: telemetryWithOptIn(settings, optedIn) },
    { notifyListeners: true }
  )

  if (optedIn) {
    // Settings opt-in also starts an observable session that needs an adoption denominator.
    trackAppOpenedOnce()
    track('telemetry_opted_in', { via })
    telemetryAdmissionListeners.forEach((listener) => listener())
    return
  }
  // Record the opt-out itself against the new preference (track() would drop it under `user_opt_out`).
  if (!sink || shuttingDown || !commonProps || !consumeBurstToken('telemetry_opted_out')) {
    return
  }
  const validated = validate('telemetry_opted_out', { via })
  if (validated.ok) {
    writeRecord(sink, commonProps, 'telemetry_opted_out', validated.props)
  }
}

// Banner dismissal persists silent opt-in: emit app_opened but no consent-change event. Keep distinct surfaces named explicitly.
export async function persistBannerAcknowledgeWithoutEmitting(): Promise<void> {
  if (!storeRef) {
    return
  }
  const settings = storeRef.getSettings()
  storeRef.updateSettings(
    { telemetry: telemetryWithOptIn(settings, true) },
    { notifyListeners: true }
  )
  // Banner resolution is first app_opened eligibility.
  trackAppOpenedOnce()
  telemetryAdmissionListeners.forEach((listener) => listener())
}

export function trackAppOpenedOnce(): void {
  if (appOpenedTrackedThisSession) {
    return
  }
  withAppOpenedSigningProvider((signingProps) => {
    if (!appOpenedTrackedThisSession) {
      // Repo count zero identifies the pre-repo cohort (onboarding-funnel-cohort-addendum.md).
      appOpenedTrackedThisSession = track('app_opened', { ...getCohortAtEmit(), ...signingProps })
      flushPickerAccepts(Date.now(), storeRef, track)
    }
  })
}

export async function shutdownTelemetry(): Promise<void> {
  // Set the gate before flush so late IPC-arrived tracks drop instead of enqueuing mid-flush.
  shuttingDown = true
  const instance = sink
  if (!instance) {
    return
  }
  try {
    instance.flush()
    instance.close()
  } catch (err) {
    // Telemetry must never crash the app on quit. Swallow.
    console.warn('[telemetry] shutdown error (ignored):', err)
  } finally {
    sink = null
  }
}

// Test-only introspection: `_`-prefixed helpers inject a fake sink and observe writes; not a runtime API.

export function _setSinkForTests(client: LocalFileSink | null): void {
  sink = client
}

export function _setCommonPropsForTests(props: events.CommonProps | null): void {
  commonProps = props
}

export function _setStoreForTests(store: Store | null): void {
  storeRef = store
}

export function _setShuttingDownForTests(value: boolean): void {
  shuttingDown = value
}

export function _resetFirstAppOpenedFiredForTests(): void {
  appOpenedTrackedThisSession = false
}
