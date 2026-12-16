import { spawn as spawnProcess, type SpawnOptions } from 'node:child_process'
import {
  pinLaunchUserDataPath,
  pinServeUserDataPath,
  resolveLaunchUserDataPath
} from './profile/launch-user-data-path'
import { headlessServeOzonePlatformSwitches } from '../../shared/app-lifecycle/launch/headless-serve-ozone-platform'
import { getMacAppBundlePath } from './serve/updates/mac-app-update-bundle'
import { getPlatformUserDataPath } from './profile/metadata'
import { isSameUserDataPath } from '../../shared/remote-runtime/serve-supervisor/serve-user-data-path'
import { superviseForegroundServe } from './serve-foreground-supervisor'
import { BACKGROUND_OPEN_ARG } from '../../shared/app-lifecycle/launch/background-open-argv'
import {
  getExecutableAppArgs,
  resolveAppChildCwd,
  resolveForegroundOrcaExecutable,
  appLaunchEnv
} from './orca-app-executable'
import {
  preflightElectronServe,
  recordElectronServeStartupAbort
} from './serve/startup/serve-electron-preflight'
import { MacServeStartupAbortError } from './serve/startup/serve-signal-exit-diagnostic'
import { RuntimeClientError } from './connection/types'

const STARTUP_ABORT_MS = 30_000

export function launchOrcaApp(): void {
  const overrideCommand = process.env.ORCA_OPEN_COMMAND
  if (typeof overrideCommand === 'string' && overrideCommand.trim().length > 0) {
    spawnDetached(overrideCommand, [], { shell: true })
    return
  }

  // Launch on the same profile whose metadata openOrca awaits.
  const userDataPath = resolveLaunchUserDataPath()
  const overrideExecutable = process.env.ORCA_APP_EXECUTABLE
  if (typeof overrideExecutable === 'string' && overrideExecutable.trim().length > 0) {
    const pinned = pinLaunchUserDataPath(
      [...getExecutableAppArgs(overrideExecutable), BACKGROUND_OPEN_ARG],
      appLaunchEnv(),
      userDataPath
    )
    spawnDetached(overrideExecutable, pinned.args, {
      ...getExecutableSpawnOptions(overrideExecutable),
      env: pinned.env
    })
    return
  }

  if (process.env.ELECTRON_RUN_AS_NODE === '1') {
    if (process.platform === 'darwin') {
      const appBundlePath = getMacAppBundlePath(process.execPath)
      if (appBundlePath) {
        // Launch the macOS bundle through Launch Services to preserve its app lifecycle.
        spawnDetached('open', getMacOpenArgs(appBundlePath, userDataPath), {
          env: appLaunchEnv()
        })
        return
      }
    }

    const pinned = pinLaunchUserDataPath(
      [...getExecutableAppArgs(process.execPath), BACKGROUND_OPEN_ARG],
      appLaunchEnv(),
      userDataPath
    )
    spawnDetached(process.execPath, pinned.args, { env: pinned.env })
    return
  }

  throw new RuntimeClientError(
    'runtime_open_failed',
    'Could not determine how to launch Orca. Start Orca manually and try again.'
  )
}

/** Nondefault profiles need a new instance: open drops env and only new instances receive --args. -g keeps the user's app in front. */
export function getMacOpenArgs(appBundlePath: string, userDataPath: string): string[] {
  if (isSameUserDataPath(userDataPath, getPlatformUserDataPath())) {
    return ['-g', appBundlePath, '--args', BACKGROUND_OPEN_ARG]
  }
  return [
    '-g',
    '-n',
    appBundlePath,
    '--args',
    `--user-data-dir=${userDataPath}`,
    BACKGROUND_OPEN_ARG
  ]
}

function spawnDetached(command: string, args: string[], options: SpawnOptions): void {
  const child = spawnProcess(command, args, {
    detached: true,
    stdio: 'ignore',
    ...options
  })
  // Why: detached launch errors are reported asynchronously after this function
  // returns; openOrca already reports the user-facing timeout if startup fails.
  child.once('error', () => {})
  child.unref()
}

export function serveOrcaApp(args: { json?: boolean } = {}): Promise<number> {
  const executable = resolveForegroundOrcaExecutable()
  const userDataPath = resolveLaunchUserDataPath()
  const preflight = preflightElectronServe(args, userDataPath)
  if (preflight === null) {
    return spawnElectronServe(executable, args, userDataPath)
  }
  return Promise.resolve(preflight).then(
    (refusal) => refusal ?? spawnElectronServe(executable, args, userDataPath)
  )
}

function spawnElectronServe(
  executable: string,
  args: { json?: boolean },
  userDataPath: string
): Promise<number> {
  const pinned = pinServeUserDataPath(
    getExecutableAppArgs(executable),
    appLaunchEnv(),
    userDataPath
  )
  const childArgs = pinned.args
  childArgs.push('--serve')
  if (args.json) {
    childArgs.push('--serve-json')
  }
  childArgs.push(...headlessServeOzonePlatformSwitches(process.platform))

  const spawnOptions: SpawnOptions = {
    detached: false,
    cwd: resolveAppChildCwd(userDataPath),
    stdio: 'inherit',
    ...getExecutableSpawnOptions(executable),
    env: pinned.env
  }
  const child = spawnProcess(executable, childArgs, spawnOptions)
  const spawnedAt = Date.now()
  return superviseForegroundServe(child).catch((error: unknown) => {
    // Why only a prompt abort: the registration abort kills the child before any JS runs.
    if (error instanceof MacServeStartupAbortError && Date.now() - spawnedAt < STARTUP_ABORT_MS) {
      recordElectronServeStartupAbort(userDataPath, error.message)
    }
    throw error
  })
}

function getExecutableSpawnOptions(executable: string): Pick<SpawnOptions, 'shell'> {
  return process.platform === 'win32' && /\.(?:cmd|bat)$/i.test(executable) ? { shell: true } : {}
}
