import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Store } from '../persistence/loading-store/store'
import { createLocalFileSink, type LocalFileSink } from '../observability/local-file-sink'
import { _setCommonPropsForTests, _setSinkForTests, _setStoreForTests, track } from './client'

// Each of these turns consent off, so a CI runner would otherwise write nothing.
const CONSENT_OVERRIDES = [
  'CI',
  'GITHUB_ACTIONS',
  'GITLAB_CI',
  'CIRCLECI',
  'TRAVIS',
  'BUILDKITE',
  'JENKINS_URL',
  'TEAMCITY_VERSION',
  'DO_NOT_TRACK',
  'ORCA_TELEMETRY_DISABLED'
]

let dir = ''
let sink: LocalFileSink

beforeEach(() => {
  for (const name of CONSENT_OVERRIDES) {
    vi.stubEnv(name, '')
  }
  dir = mkdtempSync(join(tmpdir(), 'orca-telemetry-'))
  sink = createLocalFileSink({ filePath: join(dir, 'telemetry.ndjson') })
  _setSinkForTests(sink)
  _setCommonPropsForTests({
    app_version: '1.4.311',
    platform: 'darwin',
    arch: 'arm64',
    os_release: '25.0.0',
    install_id: '11111111-1111-4111-8111-111111111111',
    session_id: '22222222-2222-4222-8222-222222222222',
    orca_channel: 'stable'
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  sink.close()
  _setSinkForTests(null)
  _setCommonPropsForTests(null)
  _setStoreForTests(null)
  rmSync(dir, { recursive: true, force: true })
})

function consentStore(optedIn: boolean): Store {
  const telemetry = {
    optedIn,
    installId: '11111111-1111-4111-8111-111111111111',
    existedBeforeTelemetryRelease: false
  }
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: track() reads consent through getSettings() only.
  return { getSettings: () => ({ telemetry }) } as unknown as Store
}

it('appends an event to the local file after consent and nothing without it', () => {
  _setStoreForTests(consentStore(false))
  expect(track('app_opened', {})).toBe(false)
  sink.flush()
  expect(existsSync(sink.filePath) ? readFileSync(sink.filePath, 'utf8') : '').toBe('')

  _setStoreForTests(consentStore(true))
  expect(track('app_opened', {})).toBe(true)
  sink.flush()
  const lines = readFileSync(sink.filePath, 'utf8').trim().split('\n')
  expect(lines).toHaveLength(1)
  expect(JSON.parse(lines[0]!)).toMatchObject({ type: 'telemetry-event', event: 'app_opened' })
})
