import { EventEmitter } from 'node:events'
import type * as ChildProcess from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { spawnMock, spawnSyncMock } = vi.hoisted(() => ({
  spawnMock: vi.fn(),
  spawnSyncMock: vi.fn()
}))

vi.mock('node:child_process', async (importOriginal) => ({
  ...(await importOriginal<typeof ChildProcess>()),
  spawn: spawnMock,
  spawnSync: spawnSyncMock
}))

import { launchOrcaApp, serveOrcaApp } from './launch'
import { headlessServeOzonePlatformSwitches } from '../../shared/app-lifecycle/launch/headless-serve-ozone-platform'

const HOST_SERVE_OZONE_SWITCHES = headlessServeOzonePlatformSwitches(process.platform)

class FakeChildProcess extends EventEmitter {
  stdout = new EventEmitter()
  kill = vi.fn()
  unref = vi.fn()
  pid = 4101
}

describe('serveOrcaApp', () => {
  const temporaryDirectories: string[] = []
  let pinProfile = ''

  beforeEach(async () => {
    spawnMock.mockReset()
    spawnSyncMock.mockReset()
    process.env.ORCA_APP_EXECUTABLE = '/Applications/Orca.app/Contents/MacOS/Orca'
    // Keep the serve preflight off the real profile, which may be served by a running app.
    const isolatedProfile = await mkdtemp(join(tmpdir(), 'orca-launch-profile-'))
    temporaryDirectories.push(isolatedProfile)
    process.env.ORCA_USER_DATA_PATH = isolatedProfile
    pinProfile = `--user-data-dir=${isolatedProfile}`
  })

  afterEach(() => {
    vi.restoreAllMocks()
    delete process.env.ORCA_APP_EXECUTABLE
    delete process.env.ORCA_APP_EXECUTABLE_NEEDS_APP_ROOT
    delete process.env.ORCA_USER_DATA_PATH
    return Promise.all(
      temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true }))
    )
  })

  it('spawns a plain foreground child with inherited stdio and no update handoff', async () => {
    const child = new FakeChildProcess()
    spawnMock.mockReturnValue(child)

    const result = serveOrcaApp({ json: true })
    queueMicrotask(() => child.emit('exit', 0, null))
    await expect(result).resolves.toBe(0)

    expect(spawnMock).toHaveBeenCalledWith(
      '/Applications/Orca.app/Contents/MacOS/Orca',
      [pinProfile, '--serve', '--serve-json', ...HOST_SERVE_OZONE_SWITCHES],
      expect.objectContaining({
        stdio: 'inherit',
        env: expect.not.objectContaining({ ORCA_SERVE_UPDATE_HANDOFF_PATH: expect.anything() })
      })
    )
  })

  it('pins the Electron child cwd to the app root instead of the caller cwd', async () => {
    const child = {
      kill: vi.fn(),
      once: vi.fn(
        (event: string, handler: (code: number | null, signal: string | null) => void) => {
          if (event === 'exit') {
            queueMicrotask(() => handler(0, null))
          }
          return child
        }
      )
    }
    spawnMock.mockReturnValue(child)

    await expect(serveOrcaApp({ json: true })).resolves.toBe(0)

    expect(spawnMock).toHaveBeenCalledWith(
      '/Applications/Orca.app/Contents/MacOS/Orca',
      [pinProfile, '--serve', '--serve-json', ...HOST_SERVE_OZONE_SWITCHES],
      expect.objectContaining({
        cwd: resolve(__dirname, '../../..')
      })
    )
  })

  it('passes the app root before serve flags for dev Electron executables', async () => {
    process.env.ORCA_APP_EXECUTABLE = '/repo/node_modules/.bin/electron'
    process.env.ORCA_APP_EXECUTABLE_NEEDS_APP_ROOT = '1'
    const child = {
      kill: vi.fn(),
      once: vi.fn(
        (event: string, handler: (code: number | null, signal: string | null) => void) => {
          if (event === 'exit') {
            queueMicrotask(() => handler(0, null))
          }
          return child
        }
      )
    }
    spawnMock.mockReturnValue(child)

    await expect(serveOrcaApp({ json: true })).resolves.toBe(0)

    expect(spawnMock).toHaveBeenCalledWith(
      '/repo/node_modules/.bin/electron',
      [
        resolve(__dirname, '../../..'),
        pinProfile,
        '--serve',
        '--serve-json',
        ...HOST_SERVE_OZONE_SWITCHES
      ],
      expect.objectContaining({
        cwd: resolve(__dirname, '../../..')
      })
    )
  })

  it.each([
    { probe: 'exits nonzero', result: { status: 1 }, expectedPrefix: ['--no-sandbox'] },
    { probe: 'succeeds', result: { status: 0 }, expectedPrefix: [] },
    {
      probe: 'times out',
      result: {
        status: null,
        error: Object.assign(new Error('timed out'), { code: 'ETIMEDOUT' })
      },
      expectedPrefix: ['--no-sandbox']
    },
    {
      probe: 'cannot start',
      result: { status: null, error: Object.assign(new Error('missing'), { code: 'ENOENT' }) },
      expectedPrefix: ['--no-sandbox']
    }
  ])(
    'uses the extracted AppImage sandbox fallback when the userns probe $probe',
    async ({ result: userNamespaceResult, expectedPrefix }) => {
      const platformDescriptor = Object.getOwnPropertyDescriptor(process, 'platform')
      const getuidDescriptor = Object.getOwnPropertyDescriptor(process, 'getuid')
      const root = await mkdtemp(join(tmpdir(), 'orca-extracted-appimage-'))
      temporaryDirectories.push(root)
      const executable = join(root, 'orca-ide')
      await writeFile(join(root, 'AppRun'), '', { mode: 0o755 })
      process.env.ORCA_APP_EXECUTABLE = executable
      Object.defineProperty(process, 'platform', { value: 'linux' })
      Object.defineProperty(process, 'getuid', { configurable: true, value: () => 1000 })
      spawnSyncMock.mockReturnValue(userNamespaceResult)
      const child = new FakeChildProcess()
      spawnMock.mockReturnValue(child)

      try {
        const result = serveOrcaApp({ json: true })
        queueMicrotask(() => child.emit('exit', 0, null))
        await expect(result).resolves.toBe(0)
        expect(spawnSyncMock).toHaveBeenCalledWith(
          'unshare',
          ['-Ur', 'true'],
          expect.objectContaining({ stdio: 'ignore', timeout: 2_000 })
        )
        expect(spawnMock).toHaveBeenCalledWith(
          executable,
          [...expectedPrefix, pinProfile, '--serve', '--serve-json', '--ozone-platform=x11'],
          // Foreground serve must share POSIX job-control signals with its CLI supervisor.
          expect.objectContaining({ detached: false })
        )
      } finally {
        if (platformDescriptor) {
          Object.defineProperty(process, 'platform', platformDescriptor)
        }
        if (getuidDescriptor) {
          Object.defineProperty(process, 'getuid', getuidDescriptor)
        } else {
          Reflect.deleteProperty(process, 'getuid')
        }
      }
    }
  )

  it('uses a shell when a Windows npm command shim is the Electron executable', async () => {
    const platformDescriptor = Object.getOwnPropertyDescriptor(process, 'platform')
    Object.defineProperty(process, 'platform', { value: 'win32' })
    process.env.ORCA_APP_EXECUTABLE = 'C:\\repo\\node_modules\\.bin\\electron.cmd'
    process.env.ORCA_USER_DATA_PATH = 'C:\\Users\\orca\\serve-profile'
    const child = {
      kill: vi.fn(),
      once: vi.fn(
        (event: string, handler: (code: number | null, signal: string | null) => void) => {
          if (event === 'exit') {
            queueMicrotask(() => handler(0, null))
          }
          return child
        }
      )
    }
    spawnMock.mockReturnValue(child)

    try {
      await expect(serveOrcaApp({ json: true })).resolves.toBe(0)
      expect(spawnMock).toHaveBeenCalledWith(
        'C:\\repo\\node_modules\\.bin\\electron.cmd',
        [`--user-data-dir=${resolve('C:\\Users\\orca\\serve-profile')}`, '--serve', '--serve-json'],
        expect.objectContaining({
          shell: true
        })
      )
    } finally {
      delete process.env.ORCA_USER_DATA_PATH
      if (platformDescriptor) {
        Object.defineProperty(process, 'platform', platformDescriptor)
      }
    }
  })
})

describe('launchOrcaApp', () => {
  beforeEach(() => {
    spawnMock.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    spawnMock.mockReset()
  })

  it('keeps the WSL bridge caller context out of the app and its terminals', () => {
    spawnMock.mockReturnValue({ once: vi.fn(), unref: vi.fn() })
    vi.stubEnv('ORCA_OPEN_COMMAND', '')
    vi.stubEnv('ORCA_APP_EXECUTABLE', '/opt/orca/orca')
    vi.stubEnv('ORCA_USER_DATA_PATH', '/tmp/orca-launch-test-profile')
    vi.stubEnv('ORCA_CLI_CWD', '/home/me/repo')
    vi.stubEnv('ORCA_CLI_WSL_DISTRO', 'Ubuntu')

    launchOrcaApp()

    expect(spawnMock).toHaveBeenCalledTimes(1)
    const { env } = spawnMock.mock.calls[0][2]
    expect(env).not.toHaveProperty('ORCA_CLI_CWD')
    expect(env).not.toHaveProperty('ORCA_CLI_WSL_DISTRO')
    expect(env?.ORCA_USER_DATA_PATH).toBe(resolve('/tmp/orca-launch-test-profile'))
  })
})
