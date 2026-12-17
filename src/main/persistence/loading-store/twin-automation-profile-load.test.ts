import type * as NodeFs from 'node:fs'
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDefaultPersistedState } from '../../../shared/orca-profiles/constants'
import type { Automation } from '../../../shared/automations/automation-definition'
import type { AutomationRun } from '../../../shared/automations/history/automation-run'
import type { Repo } from '../../../shared/repository/repo-types'
import { closeTestStores, createSqliteTestStore } from '../persistence-test-harness'
import {
  captureLegacyRunTarget,
  resolveAutomationRunTarget
} from '../../automations/ownership/run-target-resolution'

vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeFs>()
  return { ...actual, existsSync: vi.fn(actual.existsSync) }
})
vi.mock('electron', () => ({
  app: {
    getPath: () => tmpdir(),
    getName: () => 'orca-test',
    getVersion: () => '0.0.0-test',
    isPackaged: false,
    on: () => {},
    whenReady: () => Promise.resolve()
  },
  safeStorage: {
    isEncryptionAvailable: () => true,
    encryptString: (value: string) => Buffer.from(`enc:${value}`),
    decryptString: (value: Buffer) => value.toString().slice(4)
  },
  ipcMain: { on: () => {}, handle: () => {} },
  BrowserWindow: { getAllWindows: () => [] }
}))
const { Store } = await import('./store')
const stores: InstanceType<typeof Store>[] = []
afterEach(async () => {
  for (const store of stores.splice(0)) {
    store.freezeWrites()
  }
  await closeTestStores()
  vi.restoreAllMocks()
})

function repo(overrides: Partial<Repo>): Repo {
  return {
    id: 'repo-twin',
    path: '/w/twin',
    displayName: 'twin',
    badgeColor: '#737373',
    addedAt: 1,
    ...overrides
  }
}

function legacyAutomation(overrides: Record<string, unknown>): Automation {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: a legacy record omits fields (runContext, sourceContext) that later code adds.
  return {
    id: 'a',
    name: 'Nightly',
    prompt: 'go',
    precheck: null,
    agentId: 'claude',
    projectId: 'repo-twin',
    executionTargetType: 'local',
    executionTargetId: 'local',
    schedulerOwner: 'local_host_service',
    workspaceMode: 'new_per_run',
    workspaceId: null,
    baseBranch: null,
    reuseSession: false,
    timezone: 'UTC',
    rrule: 'FREQ=DAILY',
    dtstart: 10,
    enabled: true,
    nextRunAt: 20,
    missedRunPolicy: 'run_once_within_grace',
    missedRunGraceMinutes: 5,
    createdAt: 1,
    updatedAt: 2,
    ...overrides
  } as Automation
}

function legacyRun(automationId: string): AutomationRun {
  // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: only the fields the backfill reads are filled.
  return {
    id: `run-${automationId}`,
    automationId,
    title: 'old run',
    scheduledFor: 20,
    status: 'completed',
    trigger: 'manual',
    createdAt: 20,
    runNumber: 1
  } as AutomationRun
}

function twinProfileFile(): string {
  const dataFile = join(
    realpathSync(mkdtempSync(join(tmpdir(), 'orca-twin-automation-'))),
    'orca-data.json'
  )
  const state = getDefaultPersistedState(dirname(dataFile))
  state.repos = [
    repo({}),
    repo({ id: 'repo-twin', path: '/srv/twin', connectionId: 'build-host' }),
    repo({ id: 'repo-solo', path: '/w/solo' })
  ]
  state.automations = [
    legacyAutomation({ id: 'twin-enabled' }),
    legacyAutomation({ id: 'twin-already-off', enabled: false }),
    legacyAutomation({ id: 'solo', projectId: 'repo-solo' })
  ]
  state.automationRuns = [legacyRun('twin-enabled')]
  writeFileSync(dataFile, JSON.stringify(state), 'utf-8')
  return dataFile
}

function openStore(dataFile: string): InstanceType<typeof Store> {
  const store = createSqliteTestStore(Store, { dataFile })
  stores.push(store)
  return store
}

function automationById(store: InstanceType<typeof Store>, id: string): Automation {
  const found = store.listAutomations().find((entry) => entry.id === id)
  if (!found) {
    throw new Error(`missing automation ${id}`)
  }
  return found
}

describe('a legacy automation of a repo that had a remote twin, loaded through the store', () => {
  it('stays unbound to this computer and cannot run until a host is chosen', () => {
    const store = openStore(twinProfileFile())
    for (const id of ['twin-enabled', 'twin-already-off']) {
      const automation = automationById(store, id)
      expect(automation.hostNeedsChoosing).toBe(true)
      expect(automation.runContext ?? null).toBeNull()
      const target = resolveAutomationRunTarget(store, automation)
      expect(target).toMatchObject({ ok: false })
      expect(target.ok ? '' : target.error).toMatch(/choose where it runs/i)
      // Run now and catch-up capture a legacy target first; that must not bind it either.
      const captured = captureLegacyRunTarget(store, automation, false)
      expect(captured.runContext ?? null).toBeNull()
      expect(automationById(store, id).runContext ?? null).toBeNull()
    }
    expect(automationById(store, 'twin-enabled').enabled).toBe(false)
  })

  it('does not label its old runs as local runs', () => {
    const store = openStore(twinProfileFile())
    const run = store
      .getAutomationRunsSnapshot()
      .find((entry) => entry.automationId === 'twin-enabled')
    expect(run?.runContext ?? null).toBeNull()
  })

  it('keeps the marker across save and reload, and leaves other automations alone', () => {
    const dataFile = twinProfileFile()
    const store = openStore(dataFile)
    store.flush()
    const reloaded = openStore(dataFile)
    expect(automationById(reloaded, 'twin-enabled').hostNeedsChoosing).toBe(true)
    expect(automationById(reloaded, 'twin-already-off').hostNeedsChoosing).toBe(true)
    const solo = automationById(reloaded, 'solo')
    expect(solo.hostNeedsChoosing).toBeUndefined()
    expect(solo.runContext).toMatchObject({ hostId: 'local', repoId: 'repo-solo' })
  })

  it('keeps the marker through an edit that names no target, and clears it when a target is saved', () => {
    const store = openStore(twinProfileFile())
    store.updateAutomation('twin-already-off', { name: 'Renamed', enabled: true })
    const renamed = automationById(store, 'twin-already-off')
    expect(renamed.hostNeedsChoosing).toBe(true)
    expect(resolveAutomationRunTarget(store, renamed).ok).toBe(false)

    const context = store.getProjectHostSetups().find((setup) => setup.repoId === 'repo-twin')
    expect(context?.hostId).toBe('local')
    store.updateAutomation('twin-already-off', {
      projectId: 'repo-twin',
      runContext: {
        kind: 'workspace-run',
        projectId: context?.projectId ?? 'repo-twin',
        hostId: 'local',
        projectHostSetupId: context?.id ?? 'repo-twin',
        repoId: 'repo-twin',
        path: '/w/twin'
      }
    })
    const chosen = automationById(store, 'twin-already-off')
    expect(chosen.hostNeedsChoosing).toBeUndefined()
    expect(chosen.runContext).toMatchObject({ hostId: 'local', repoId: 'repo-twin' })
  })

  it('clears the marker when an edit names only the project, as the CLI does', () => {
    const store = openStore(twinProfileFile())
    store.updateAutomation('twin-already-off', { projectId: 'repo-solo' })
    const moved = automationById(store, 'twin-already-off')
    expect(moved.runContext).toMatchObject({ hostId: 'local', repoId: 'repo-solo' })
    expect(moved.hostNeedsChoosing).toBeUndefined()
  })
})
