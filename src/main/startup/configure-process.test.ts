import { mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { patchPackagedProcessPath } from './configure-process'

vi.mock('electron', () => {
  const paths = new Map<string, string>([['appData', '/tmp/app-data']])
  return {
    app: {
      getPath: vi.fn((name: string) => paths.get(name) ?? ''),
      setPath: vi.fn((name: string, value: string) => {
        paths.set(name, value)
      }),
      isPackaged: true,
      commandLine: { appendSwitch: vi.fn(), getSwitchValue: vi.fn(() => '') }
    },
    shell: { openExternal: vi.fn() }
  }
})

const originalPlatform = Object.getOwnPropertyDescriptor(process, 'platform')
const originalPath = process.env.PATH
const originalPathCapital = process.env.Path

afterEach(() => {
  if (originalPlatform) {
    Object.defineProperty(process, 'platform', originalPlatform)
  }
  process.env.PATH = originalPath
  if (originalPathCapital === undefined) {
    delete process.env.Path
  } else {
    process.env.Path = originalPathCapital
  }
})

it('prepends Windows shims and appends npm, pnpm, and Yarn bins behind the inherited PATH', () => {
  const home = homedir()
  const system = 'C:\\Windows\\System32'
  Object.defineProperty(process, 'platform', { configurable: true, value: 'win32' })
  delete process.env.Path
  process.env.PATH = system

  patchPackagedProcessPath()

  const segments = (process.env.PATH ?? '').split(';')
  for (const shim of [join(home, '.volta', 'bin'), join(home, '.local', 'bin')]) {
    expect(segments.indexOf(shim)).toBeGreaterThan(-1)
    expect(segments.indexOf(shim)).toBeLessThan(segments.indexOf(system))
  }
  for (const fallback of [
    join(home, 'AppData', 'Roaming', 'npm'),
    join(home, 'AppData', 'Local', 'pnpm'),
    join(home, 'AppData', 'Local', 'Yarn', 'bin')
  ]) {
    expect(segments.indexOf(fallback)).toBeGreaterThan(segments.indexOf(system))
  }
})

describe('configureDevUserDataPath', () => {
  it('forces Electron home into the disposable E2E profile', async () => {
    const { app } = await import('electron')
    const { configureDevUserDataPath } = await import('./configure-process')
    const originalE2EUserDataDir = process.env.ORCA_E2E_USER_DATA_DIR
    const originalE2EHomeDir = process.env.ORCA_E2E_HOME_DIR
    const originalHome = process.env.HOME
    const originalUserProfile = process.env.USERPROFILE
    const tempRoot = mkdtempSync(join(tmpdir(), 'orca-configure-e2e-home-'))
    const e2eRoot = join(tempRoot, 'user-data')
    const e2eHome = join(tempRoot, 'home')
    process.env.ORCA_E2E_USER_DATA_DIR = e2eRoot
    process.env.ORCA_E2E_HOME_DIR = e2eHome
    process.env.HOME = e2eHome
    process.env.USERPROFILE = e2eHome

    try {
      configureDevUserDataPath(true)
    } finally {
      rmSync(tempRoot, { recursive: true, force: true })
      if (originalE2EUserDataDir === undefined) {
        delete process.env.ORCA_E2E_USER_DATA_DIR
      } else {
        process.env.ORCA_E2E_USER_DATA_DIR = originalE2EUserDataDir
      }
      if (originalE2EHomeDir === undefined) {
        delete process.env.ORCA_E2E_HOME_DIR
      } else {
        process.env.ORCA_E2E_HOME_DIR = originalE2EHomeDir
      }
      if (originalHome === undefined) {
        delete process.env.HOME
      } else {
        process.env.HOME = originalHome
      }
      if (originalUserProfile === undefined) {
        delete process.env.USERPROFILE
      } else {
        process.env.USERPROFILE = originalUserProfile
      }
    }

    expect(app.setPath).toHaveBeenCalledWith('home', e2eHome)
    expect(app.setPath).toHaveBeenCalledWith('userData', e2eRoot)
  })

  it('rejects an E2E launch whose Node home escaped the disposable profile', async () => {
    const { configureDevUserDataPath } = await import('./configure-process')
    const originalE2EUserDataDir = process.env.ORCA_E2E_USER_DATA_DIR
    const originalE2EHomeDir = process.env.ORCA_E2E_HOME_DIR
    const originalHome = process.env.HOME
    const originalUserProfile = process.env.USERPROFILE
    const e2eRoot = mkdtempSync(join(tmpdir(), 'orca-configure-e2e-escape-'))
    process.env.ORCA_E2E_USER_DATA_DIR = e2eRoot
    process.env.ORCA_E2E_HOME_DIR = join(e2eRoot, 'home')
    process.env.HOME = join(e2eRoot, 'escaped-home')
    process.env.USERPROFILE = join(e2eRoot, 'escaped-home')

    try {
      expect(() => configureDevUserDataPath(true)).toThrow(/disposable home boundary/)
    } finally {
      rmSync(e2eRoot, { recursive: true, force: true })
      restoreEnv('ORCA_E2E_USER_DATA_DIR', originalE2EUserDataDir)
      restoreEnv('ORCA_E2E_HOME_DIR', originalE2EHomeDir)
      restoreEnv('HOME', originalHome)
      restoreEnv('USERPROFILE', originalUserProfile)
    }
  })

  it('uses an explicit dev userData override when provided', async () => {
    const { app } = await import('electron')
    const { configureDevUserDataPath } = await import('./configure-process')
    const originalOverride = process.env.ORCA_DEV_USER_DATA_PATH
    process.env.ORCA_DEV_USER_DATA_PATH = '/tmp/orca-dev-repro'

    try {
      configureDevUserDataPath(true)
    } finally {
      if (originalOverride === undefined) {
        delete process.env.ORCA_DEV_USER_DATA_PATH
      } else {
        process.env.ORCA_DEV_USER_DATA_PATH = originalOverride
      }
    }

    expect(app.setPath).toHaveBeenCalledWith('userData', '/tmp/orca-dev-repro')
  })

  it('moves dev runs onto an orca-dev userData path', async () => {
    const { app } = await import('electron')
    const { configureDevUserDataPath } = await import('./configure-process')

    delete process.env.ORCA_DEV_USER_DATA_PATH
    configureDevUserDataPath(true)

    // Why: production code uses path.join(app.getPath('appData'), 'orca-dev')
    // which produces platform-specific separators.
    expect(app.setPath).toHaveBeenCalledWith('userData', join('/tmp/app-data', 'orca-dev'))
  })

  it('pins packaged runs to their default userData path so a later setName cannot move it', async () => {
    const { app } = await import('electron')
    const { configureDevUserDataPath } = await import('./configure-process')

    vi.mocked(app.setPath).mockClear()
    configureDevUserDataPath(false)

    expect(app.setPath).toHaveBeenCalledTimes(1)
    expect(app.setPath).toHaveBeenCalledWith('userData', app.getPath('userData'))
  })
})

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key]
  } else {
    process.env[key] = value
  }
}
