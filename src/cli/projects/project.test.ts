import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PROJECT_HOST_SETUP_HOST_TARGET_RUNTIME_CAPABILITY } from '../../shared/remote-runtime/protocol/worktree-runtime-capabilities'
import { ProjectHostSetupUpdate } from '../../shared/rpc-contract/projects/project-runtime-params'
import { RuntimeClient } from '../runtime/client'
import { RuntimeClientError } from '../runtime/connection/types'
import { wslHostWindowsDriveRefusalMessage } from '../../shared/remote-runtime/wsl-hosts/wsl-host-windows-drive-refusal'
import { PROJECT_HANDLERS } from './project'
import { REPO_HANDLERS } from './repo'

const CWD = join(tmpdir(), 'orca-project-cli-cwd')
const SETUP_METHODS = {
  'project setup-existing-folder': 'projectHostSetup.setupExistingFolder',
  'project setup-create': 'projectHostSetup.create',
  'project setup-update': 'projectHostSetup.update'
} as const
type SetupCommand = keyof typeof SETUP_METHODS
const COMMANDS: SetupCommand[] = [
  'project setup-existing-folder',
  'project setup-create',
  'project setup-update'
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function createClient({ setupHostId = 'local' }: { setupHostId?: string } = {}): RuntimeClient {
  const client = new RuntimeClient('/mock/orca', undefined, null, null)
  vi.spyOn(client, 'call').mockImplementation(async (method) => ({
    id: 'req-1',
    ok: true,
    _meta: { runtimeId: 'mock-host' },
    result:
      method === 'project.list'
        ? { projects: [{ id: 'p1', displayName: 'P1' }] }
        : method === 'status.get'
          ? { capabilities: [PROJECT_HOST_SETUP_HOST_TARGET_RUNTIME_CAPABILITY] }
          : method === 'projectHostSetup.list'
            ? { setups: [{ id: 's1', hostId: setupHostId }] }
            : {}
  }))
  return client
}

function runSetup(
  command: SetupCommand,
  client: RuntimeClient,
  host: string | undefined,
  path: string
) {
  const flags = new Map<string, string | boolean>([
    ['path', path],
    command === 'project setup-update' ? ['setup', 's1'] : ['project', 'p1']
  ])
  if (host !== undefined) {
    flags.set('host', host)
  }
  return PROJECT_HANDLERS[command]!({ flags, client, cwd: CWD, json: true })
}

function sentPath(command: SetupCommand, client: RuntimeClient): unknown {
  const call = vi
    .mocked(client.call)
    .mock.calls.find(([method]) => method === SETUP_METHODS[command])
  const params = call?.[1]
  const fields = command === 'project setup-update' && isRecord(params) ? params.updates : params
  return isRecord(fields) ? fields.path : undefined
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('project setup --path', () => {
  it.each(COMMANDS)(
    '%s resolves a relative local-host path against the caller cwd',
    async (command) => {
      const client = createClient()

      await runSetup(command, client, 'local', './repo')

      expect(sentPath(command, client)).toBe(resolve(CWD, 'repo'))
    }
  )

  it('project setup-update without --host resolves --path against the caller cwd', async () => {
    const client = createClient()
    await runSetup('project setup-update', client, undefined, './repo')
    expect(sentPath('project setup-update', client)).toBe(resolve(CWD, 'repo'))
  })
})

describe('project setup-update clearing flags', () => {
  it('preserves empty --worktree-base-path and --git-username through CLI and RPC', async () => {
    const client = createClient()
    const flags = new Map<string, string | boolean>([
      ['setup', 's1'],
      ['worktree-base-path', ''],
      ['git-username', '']
    ])

    await PROJECT_HANDLERS['project setup-update']!({ flags, client, cwd: CWD, json: true })

    const call = vi
      .mocked(client.call)
      .mock.calls.find(([method]) => method === 'projectHostSetup.update')
    expect(call).toBeDefined()
    const parsed = ProjectHostSetupUpdate.parse(call?.[1])
    expect(parsed.updates.worktreeBasePath).toBe('')
    expect(parsed.updates.gitUsername).toBe('')
  })
})

describe('project setup-update empty --path', () => {
  it('refuses an empty --path instead of reporting an update that leaves the setup path unchanged', async () => {
    const client = createClient()
    const flags = new Map<string, string | boolean>([
      ['setup', 's1'],
      ['path', '']
    ])

    await expect(
      PROJECT_HANDLERS['project setup-update']!({ flags, client, cwd: CWD, json: true })
    ).rejects.toThrow('Missing value for --path')
    expect(
      vi.mocked(client.call).mock.calls.some(([method]) => method === 'projectHostSetup.update')
    ).toBe(false)
  })
})

describe('project setup-update --kind git on a WSL host Windows-drive folder', () => {
  it('asks the host for the Git upgrade and surfaces its refusal', async () => {
    const client = createClient()
    const refusal = wslHostWindowsDriveRefusalMessage('C:\\src\\app')
    vi.mocked(client.call).mockImplementation(async (method) => {
      if (method === 'projectHostSetup.update') {
        throw new RuntimeClientError('runtime_error', refusal)
      }
      return { id: 'req-1', ok: true, _meta: { runtimeId: 'mock-host' }, result: {} }
    })
    const flags = new Map<string, string | boolean>([
      ['setup', 's1'],
      ['kind', 'git']
    ])

    await expect(
      PROJECT_HANDLERS['project setup-update']!({ flags, client, cwd: CWD, json: true })
    ).rejects.toThrow(refusal)
    const call = vi
      .mocked(client.call)
      .mock.calls.find(([method]) => method === 'projectHostSetup.update')
    expect(ProjectHostSetupUpdate.parse(call?.[1]).updates.kind).toBe('git')
  })
})

describe('empty --kind', () => {
  it('repo add rejects an empty --kind before calling the runtime', async () => {
    const client = createClient()
    const flags = new Map<string, string | boolean>([
      ['path', '/srv/repo'],
      ['kind', '']
    ])

    await expect(
      REPO_HANDLERS['repo add']!({ flags, client, cwd: CWD, json: true })
    ).rejects.toThrow('--kind must be git or folder')
    expect(client.call).not.toHaveBeenCalled()
  })

  it.each(COMMANDS)('%s rejects an empty --kind before calling the runtime', async (command) => {
    const client = createClient()
    const flags = new Map<string, string | boolean>([
      ['path', '/srv/repo'],
      ['host', 'box'],
      ['kind', ''],
      command === 'project setup-update' ? ['setup', 's1'] : ['project', 'p1']
    ])

    await expect(
      PROJECT_HANDLERS[command]!({ flags, client, cwd: CWD, json: true })
    ).rejects.toThrow('--kind must be git or folder')
    expect(client.call).not.toHaveBeenCalled()
  })
})
