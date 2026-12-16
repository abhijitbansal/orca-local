import { reenterPackagedElectron } from '../app-launch/packaged-cli-interpreter'
import { spawn } from 'node:child_process'
import type { CommandHandler } from '../../dispatch/dispatch'
import { formatCliStatus, formatCliStatus as formatStatus } from '../status/cli-status-format'
import { printResult } from '../../output/command-result-output'
import { RuntimeClientError } from '../connection/types'
import { serveOrcaApp } from '../launch'
import { stripElectronRunAsNode } from '../orca-app-executable'
import { resolveCliStatusCaller } from '../status/status-caller'
import type { ClaimResult } from '../../../shared/window-ownership/window-ownership-contracts'
import { resolveOpenNewWindowClaim } from '../../windows/open-new-window-target'
import { resolveInvokedCliCommand } from '../../orchestration/recovery/runtime-compatibility'

function envRecord(): Record<string, string> {
  // Inherited ELECTRON_RUN_AS_NODE would force nested Electron children into plain Node mode.
  const env = stripElectronRunAsNode(process.env)
  return Object.fromEntries(
    Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined)
  )
}

function withTeammateModeAuto(args: string[]): string[] {
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--teammate-mode' || arg.startsWith('--teammate-mode=')) {
      return args
    }
  }
  return ['--teammate-mode', 'auto', ...args]
}

async function runClaudeAgentTeams(env: Record<string, string>, args: string[]): Promise<number> {
  return await new Promise((resolve, reject) => {
    const child = spawn('claude', withTeammateModeAuto(args), {
      stdio: 'inherit',
      env
    })
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (typeof code === 'number') {
        resolve(code)
        return
      }
      resolve(signal ? 1 : 0)
    })
  })
}

export const CORE_HANDLERS: Record<string, CommandHandler> = {
  'claude-teams': async ({ client, rawArgs }) => {
    if (process.platform === 'win32') {
      throw new RuntimeClientError(
        'unsupported_platform',
        'Claude Agent Teams native panes are not supported on Windows.'
      )
    }
    const paneKey = process.env.ORCA_PANE_KEY
    if (!paneKey) {
      throw new RuntimeClientError(
        'invalid_environment',
        `${resolveInvokedCliCommand()} claude-teams must be run inside an Orca terminal.`
      )
    }
    const inheritedEnv = envRecord()
    const response = await client.call<{
      launch: { env: Record<string, string>; envToDelete?: string[] }
    }>('agentTeams.prepareLaunch', {
      paneKey,
      env: inheritedEnv,
      prepareAuth: true
    })
    for (const key of response.result.launch.envToDelete ?? []) {
      delete inheritedEnv[key]
    }
    process.exitCode = await runClaudeAgentTeams(
      {
        ...inheritedEnv,
        ...response.result.launch.env
      },
      rawArgs ?? []
    )
  },
  open: async ({ flags, client, cwd, json }) => {
    const newWindow = flags.get('new-window') === true
    const hasTarget =
      flags.has('target') ||
      flags.has('project') ||
      flags.has('worktree') ||
      flags.has('bot') ||
      flags.has('host')
    if (!newWindow) {
      if (hasTarget) {
        throw new RuntimeClientError(
          'invalid_argument',
          'Pass --new-window to open a project, workspace, or bot in a new window. Usage: orca open --new-window [<project|workspace> | --bot <bot>]'
        )
      }
      const result = await client.openOrca()
      printResult(result, json, formatCliStatus)
      return
    }
    const status = await client.getCliStatus()
    if (!status.result.runtime.reachable) {
      await client.openOrca()
    }
    const { claim, label } = await resolveOpenNewWindowClaim({ flags, client, cwd })
    const claimed = await client.call<ClaimResult>('window.claim', {
      item: claim,
      target: 'new-window',
      select: true
    })
    if (!claimed.result.ok) {
      throw new RuntimeClientError(
        claimed.result.code,
        claimed.result.message ??
          `Could not open ${claim.kind} "${label}" in a new window (${claimed.result.code}).`
      )
    }
    const windowKey = claimed.result.windowKey
    printResult(
      {
        ...claimed,
        result: {
          ok: true as const,
          windowKey,
          kind: claim.kind,
          label,
          claim
        }
      },
      json,
      (result) => `Opened ${result.kind} "${result.label}" in window ${result.windowKey}`
    )
  },
  serve: async ({ json }) => {
    reenterPackagedElectron()
    process.exitCode = await serveOrcaApp({ json })
  },
  status: async ({ client, json }) => {
    const result = await client.getCliStatus()
    if (!json && !result.result.runtime.reachable) {
      process.exitCode = 1
    }
    const caller = result.result.runtime.reachable
      ? await resolveCliStatusCaller(client)
      : undefined
    printResult(
      caller === undefined ? result : { ...result, result: { ...result.result, caller } },
      json,
      formatStatus
    )
  }
}
