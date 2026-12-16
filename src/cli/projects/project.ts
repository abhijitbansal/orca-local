import type {
  Project,
  ProjectHostSetup,
  ProjectHostSetupCloneArgs,
  ProjectHostSetupCreateArgs,
  ProjectHostSetupCreateResult,
  ProjectHostSetupDeleteResult,
  ProjectHostSetupExistingFolderArgs,
  ProjectHostSetupResult,
  ProjectHostSetupUpdateArgs,
  ProjectHostSetupUpdateResult
} from '../../shared/project/project-types'
import type { ExecutionHostId } from '../../shared/execution-host/execution-host'
import type { CommandHandler } from '../dispatch/dispatch'
import {
  formatProjectHostSetupCreateResult,
  formatProjectHostSetupDeleteResult,
  formatProjectHostSetupList,
  formatProjectHostSetupResult,
  formatProjectHostSetupUpdateResult,
  formatProjectList
} from './project-format'
import { printResult } from '../output/command-result-output'
import { hostFilterMatchesHostId, parseHostFlag } from '../hosts/execution-host-flag'
import {
  getOptionalRepoKind,
  getOptionalStringFlag,
  getOptionalStringFlagAllowingEmpty,
  getPresentStringFlag,
  getRequiredStringFlag
} from '../arguments/flags'
import { findProjectSetups, resolveProjectIdSelector } from './project-selector'
import { resolveRepoPathArgument } from './repo-path-arguments'
import { RuntimeClientError } from '../runtime/connection/types'
import { callProjectHostSetup } from './project-host-setup-rpc'

function getRequiredHostId(flags: Map<string, string | boolean>): ExecutionHostId {
  const host = parseHostFlag(flags)
  if (!host) {
    throw new RuntimeClientError('invalid_argument', 'Missing required --host')
  }
  return host.id
}

export const PROJECT_HANDLERS: Record<string, CommandHandler> = {
  'project list': async ({ client, json }) => {
    const result = await client.call<{ projects: Project[] }>('project.list')
    printResult(result, json, formatProjectList)
  },
  'project setups': async ({ flags, client, json }) => {
    const projectFilter = getOptionalStringFlag(flags, 'project')
    const hostFilter = parseHostFlag(flags)
    const result = await callProjectHostSetup<{ setups: ProjectHostSetup[] }>(
      client,
      'projectHostSetup.list'
    )
    const projectSetups =
      projectFilter === undefined
        ? result.result.setups
        : await findProjectSetups(client, result.result.setups, projectFilter)
    const setups = projectSetups.filter(
      (setup) => hostFilter === undefined || hostFilterMatchesHostId(hostFilter, setup.hostId)
    )
    printResult({ ...result, result: { setups } }, json, formatProjectHostSetupList)
  },
  'project setup-existing-folder': async ({ flags, client, cwd, json }) => {
    const rawPath = getRequiredStringFlag(flags, 'path')
    const kind = getOptionalRepoKind(flags)
    const hostId = getRequiredHostId(flags)
    const args: ProjectHostSetupExistingFolderArgs = {
      hostId,
      path: resolveRepoPathArgument(rawPath, cwd, false, 'Project setup existing folder'),
      kind,
      displayName: getOptionalStringFlag(flags, 'display-name'),
      // Last, so a bad local flag fails before the name lookup reaches the server.
      projectId: await resolveProjectIdSelector(client, getRequiredStringFlag(flags, 'project'))
    }
    const result = await callProjectHostSetup<{ result: ProjectHostSetupResult }>(
      client,
      'projectHostSetup.setupExistingFolder',
      args
    )
    printResult(result, json, formatProjectHostSetupResult)
  },
  'project setup-clone': async ({ flags, client, cwd, json }) => {
    const rawDestination = getRequiredStringFlag(flags, 'destination')
    const args: ProjectHostSetupCloneArgs = {
      hostId: getRequiredHostId(flags),
      url: getRequiredStringFlag(flags, 'url'),
      destination: resolveRepoPathArgument(rawDestination, cwd, false, 'Project setup clone'),
      folderName: getOptionalStringFlag(flags, 'folder-name'),
      displayName: getOptionalStringFlag(flags, 'display-name'),
      projectId: await resolveProjectIdSelector(client, getRequiredStringFlag(flags, 'project'))
    }
    const result = await callProjectHostSetup<{ result: ProjectHostSetupResult }>(
      client,
      'projectHostSetup.clone',
      args
    )
    printResult(result, json, formatProjectHostSetupResult)
  },
  'project setup-create': async ({ flags, client, cwd, json }) => {
    const path = getOptionalStringFlag(flags, 'path')
    const kind = getOptionalRepoKind(flags)
    const hostId = getRequiredHostId(flags)
    const args: ProjectHostSetupCreateArgs = {
      hostId,
      setupId: getOptionalStringFlag(flags, 'setup-id'),
      path:
        path === undefined
          ? undefined
          : resolveRepoPathArgument(path, cwd, false, 'Project setup create'),
      kind,
      displayName: getOptionalStringFlag(flags, 'display-name'),
      worktreeBasePath: getOptionalStringFlag(flags, 'worktree-base-path'),
      gitUsername: getOptionalStringFlag(flags, 'git-username'),
      setupState: getOptionalSetupState(flags),
      setupMethod: getOptionalIndependentSetupMethod(flags),
      projectId: await resolveProjectIdSelector(client, getRequiredStringFlag(flags, 'project'))
    }
    const result = await callProjectHostSetup<{ result: ProjectHostSetupCreateResult }>(
      client,
      'projectHostSetup.create',
      args
    )
    printResult(result, json, formatProjectHostSetupCreateResult)
  },
  'project setup-update': async ({ flags, client, cwd, json }) => {
    // An explicitly empty --path must fail: the update would report success while keeping the old path.
    const path = getPresentStringFlag(flags, 'path')
    const setupId = getRequiredStringFlag(flags, 'setup')
    const kind = getOptionalRepoKind(flags)
    const args: ProjectHostSetupUpdateArgs = {
      setupId,
      updates: {
        displayName: getOptionalStringFlag(flags, 'display-name'),
        path:
          path === undefined
            ? undefined
            : resolveRepoPathArgument(path, cwd, false, 'Project setup update'),
        worktreeBasePath: getOptionalStringFlagAllowingEmpty(flags, 'worktree-base-path'),
        gitUsername: getOptionalStringFlagAllowingEmpty(flags, 'git-username'),
        kind,
        setupState: getOptionalSetupState(flags),
        setupMethod: getOptionalSetupMethod(flags)
      }
    }
    const result = await callProjectHostSetup<{ result: ProjectHostSetupUpdateResult }>(
      client,
      'projectHostSetup.update',
      args
    )
    printResult(result, json, formatProjectHostSetupUpdateResult)
  },
  'project setup-delete': async ({ flags, client, json }) => {
    const result = await callProjectHostSetup<{ result: ProjectHostSetupDeleteResult }>(
      client,
      'projectHostSetup.delete',
      {
        setupId: getRequiredStringFlag(flags, 'setup'),
        force: flags.get('force') === true
      }
    )
    printResult(result, json, formatProjectHostSetupDeleteResult)
  }
}

function getOptionalSetupState(
  flags: Map<string, string | boolean>
): ProjectHostSetupUpdateArgs['updates']['setupState'] {
  const state = getOptionalStringFlag(flags, 'state')
  if (state === undefined) {
    return undefined
  }
  if (
    state === 'ready' ||
    state === 'not-set-up' ||
    state === 'setting-up' ||
    state === 'error' ||
    state === 'unsupported'
  ) {
    return state
  }
  throw new RuntimeClientError(
    'invalid_argument',
    '--state must be ready, not-set-up, setting-up, error, or unsupported'
  )
}

function getOptionalIndependentSetupMethod(
  flags: Map<string, string | boolean>
): ProjectHostSetupCreateArgs['setupMethod'] {
  const method = getOptionalStringFlag(flags, 'method')
  if (method === undefined) {
    return undefined
  }
  if (method === 'imported-existing-folder' || method === 'cloned' || method === 'provisioned') {
    return method
  }
  throw new RuntimeClientError(
    'invalid_argument',
    '--method must be imported-existing-folder, cloned, or provisioned'
  )
}

function getOptionalSetupMethod(
  flags: Map<string, string | boolean>
): ProjectHostSetupUpdateArgs['updates']['setupMethod'] {
  const method = getOptionalStringFlag(flags, 'method')
  if (method === undefined) {
    return undefined
  }
  if (
    method === 'legacy-repo' ||
    method === 'imported-existing-folder' ||
    method === 'cloned' ||
    method === 'provisioned'
  ) {
    return method
  }
  throw new RuntimeClientError(
    'invalid_argument',
    '--method must be legacy-repo, imported-existing-folder, cloned, or provisioned'
  )
}
