import { describe, expect, it } from 'vitest'
import { getDefaultPersistedState } from '../../../shared/orca-profiles/constants'
import type { PersistedState } from '../../../shared/orca-profiles/persisted-state-types'
import type { Automation } from '../../../shared/automations/automation-definition'
import type { Repo } from '../../../shared/repository/repo-types'
import {
  isRemoteExecutionHostRow,
  STRIPPED_REMOTE_STATE_KEYS,
  stripRemoteExecutionHostState
} from './remote-execution-host-strip'

// oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: fixture rows omit fields the strip never reads.
function fixture<T>(value: unknown): T {
  return value as T
}

const LOCAL_WT = 'repo-local::/w/local'
const SSH_WT = 'repo-ssh::/w/ssh'
const RUNTIME_WT = 'repo-runtime::/w/runtime'

function repo(overrides: Partial<Repo>): Repo {
  return {
    id: 'repo-local',
    path: '/w/local',
    displayName: 'r',
    badgeColor: '#737373',
    addedAt: 1,
    ...overrides
  }
}

function legacyProfile(): PersistedState {
  const state = getDefaultPersistedState('/home/test')
  state.repos = [
    repo({}),
    repo({ id: 'repo-ssh', path: '/w/ssh', connectionId: 'build-host' }),
    repo({ id: 'repo-ssh-host-only', path: '/w/ssh2', executionHostId: 'ssh:build-host' }),
    repo({ id: 'repo-runtime', path: '/w/runtime', executionHostId: 'runtime:env-1' }),
    repo({ id: 'repo-malformed', path: '/w/bad', executionHostId: fixture('ssh:') })
  ]
  state.projectHostSetups = [
    {
      id: 'repo-local',
      projectId: 'p',
      hostId: 'local',
      repoId: 'repo-local',
      path: '/w/local',
      displayName: 'l',
      setupState: 'ready',
      setupMethod: 'imported-existing-folder',
      createdAt: 1,
      updatedAt: 1
    },
    {
      id: 'setup-ssh',
      projectId: 'p',
      hostId: 'ssh:build-host',
      repoId: 'repo-ssh',
      path: '/w/ssh',
      displayName: 's',
      setupState: 'ready',
      setupMethod: 'imported-existing-folder',
      createdAt: 1,
      updatedAt: 1
    }
  ]
  state.projectGroups = [
    fixture({
      id: 'group-local',
      name: 'g',
      createdFrom: 'manual',
      parentPath: '/f/local',
      createdAt: 1
    }),
    fixture({
      id: 'group-ssh',
      name: 'g',
      createdFrom: 'manual',
      parentPath: '/f/ssh',
      connectionId: 'build-host',
      createdAt: 1
    })
  ]
  state.folderWorkspaces = [
    fixture({
      id: 'fw-local',
      projectGroupId: 'group-local',
      name: 'a',
      folderPath: '/f/local',
      createdAt: 1
    }),
    fixture({
      id: 'fw-runtime',
      projectGroupId: 'group-local',
      name: 'b',
      folderPath: '/f/b',
      executionHostId: 'runtime:env-1',
      createdAt: 1
    })
  ]
  state.worktreeMeta = {
    [LOCAL_WT]: fixture({ hostId: 'local', lastActivityAt: 1, createdAt: 1 }),
    [SSH_WT]: fixture({ lastActivityAt: 1, createdAt: 1 }), // legacy row: no hostId, owned by a stripped repo
    [RUNTIME_WT]: fixture({ hostId: 'runtime:env-1', lastActivityAt: 1, createdAt: 1 }),
    'global-floating-terminal': fixture({ lastActivityAt: 1, createdAt: 1 })
  }
  state.worktreeLineageById = { [SSH_WT]: fixture({ parentWorktreeId: LOCAL_WT }) }
  state.workspaceLineageByChildKey = {
    [`worktree:${SSH_WT}`]: fixture({ parentWorkspaceKey: `worktree:${LOCAL_WT}` })
  }
  state.worktreeMetaByIdentity = {
    'wt2:local:instance-local': fixture({ hostId: 'local' }),
    'wt2:ssh%3Abuild-host:instance-ssh': fixture({ hostId: 'ssh:build-host' }),
    'wt2:runtime%3Aenv-1:instance-rt': fixture({ hostId: 'runtime:env-1' })
  }
  state.worktreeIdentityAliases = {
    [`local|${LOCAL_WT}`]: ['wt2:local:instance-local', 'wt2:ssh%3Abuild-host:instance-ssh'],
    [`ssh:build-host|${SSH_WT}`]: ['wt2:ssh%3Abuild-host:instance-ssh'],
    [`|${SSH_WT}`]: ['wt2:local:instance-local']
  }
  state.workspaceSessionsByHostId = {
    'ssh:build-host': state.workspaceSession,
    'runtime:env-1': state.workspaceSession
  }
  state.retiredWorktreeNamesByNamespace = {
    'local:/w': fixture({}),
    'ssh:user@host:22:/w': fixture({}),
    'ssh:?:/w': fixture({}),
    'runtime:env-1:/w': fixture({})
  }
  state.retiredWorktreeNamesByRepo = { 'repo-local': fixture({}), 'repo-ssh': fixture({}) }
  state.sparsePresetsByRepo = { 'repo-local': [], 'repo-ssh': [] }
  state.sshTargets = [
    {
      id: 'build-host',
      label: 'b',
      host: 'b.test',
      port: 22,
      username: 'u',
      source: 'manual',
      generation: 3
    }
  ]
  state.sshTargetGenerationCounter = 3
  state.deletedSshConfigAliases = ['old']
  state.removedSshTargetTombstones = [fixture({ id: 'gone' })]
  state.sshRemotePtyLeases = [
    fixture({ id: 'lease-1', targetId: 'build-host', worktreeId: SSH_WT, state: 'attached' })
  ]
  state.sshPtyConsumerRecoveries = [
    fixture({ targetId: 'build-host', ownerLease: 'sealed', clientInstanceId: 'c' })
  ]
  return state
}

describe('stripRemoteExecutionHostState', () => {
  it('is a no-op on a default profile', () => {
    const state = getDefaultPersistedState('/home/test')
    expect(stripRemoteExecutionHostState(state)).toEqual({
      changed: false,
      strippedRepoIds: [],
      legacyRecoveryTargetIds: []
    })
    expect(state.sshTargets).toEqual([])
  })

  it('drops every repo that names an ssh/runtime host, including a malformed id, and keeps local rows', () => {
    const state = legacyProfile()
    const result = stripRemoteExecutionHostState(state)
    expect(result.changed).toBe(true)
    expect(state.repos.map((r) => r.id)).toEqual(['repo-local'])
    expect(result.strippedRepoIds.sort()).toEqual([
      'repo-malformed',
      'repo-runtime',
      'repo-ssh',
      'repo-ssh-host-only'
    ])
    expect(state.projectHostSetups.map((s) => s.id)).toEqual(['repo-local'])
    expect(state.projectGroups.map((g) => g.id)).toEqual(['group-local'])
    expect(state.folderWorkspaces.map((f) => f.id)).toEqual(['fw-local'])
  })

  it('deletes the six SSH keys so the defaults spread re-supplies empty values', () => {
    const state = legacyProfile()
    stripRemoteExecutionHostState(state)
    for (const key of STRIPPED_REMOTE_STATE_KEYS) {
      expect(Object.hasOwn(state, key)).toBe(false)
    }
  })

  it('returns legacy recovery target ids for keychain cleanup', () => {
    expect(stripRemoteExecutionHostState(legacyProfile()).legacyRecoveryTargetIds).toEqual([
      'build-host'
    ])
  })

  it('removes worktree metadata owned by stripped repos or remote hosts, with lineage companions and identity rows', () => {
    const state = legacyProfile()
    stripRemoteExecutionHostState(state)
    expect(Object.keys(state.worktreeMeta).sort()).toEqual(
      ['global-floating-terminal', LOCAL_WT].sort()
    )
    expect(state.worktreeLineageById).toEqual({})
    expect(state.workspaceLineageByChildKey).toEqual({})
    expect(Object.keys(state.worktreeMetaByIdentity ?? {})).toEqual(['wt2:local:instance-local'])
    expect(state.worktreeIdentityAliases).toEqual({
      [`local|${LOCAL_WT}`]: ['wt2:local:instance-local']
    })
  })

  it('empties every non-local session partition and remote retirement namespaces', () => {
    const state = legacyProfile()
    stripRemoteExecutionHostState(state)
    expect(state.workspaceSessionsByHostId).toEqual({})
    expect(Object.keys(state.retiredWorktreeNamesByNamespace ?? {})).toEqual(['local:/w'])
    expect(Object.keys(state.retiredWorktreeNamesByRepo ?? {})).toEqual(['repo-local'])
    expect(Object.keys(state.sparsePresetsByRepo)).toEqual(['repo-local'])
  })

  it('is idempotent', () => {
    const state = legacyProfile()
    stripRemoteExecutionHostState(state)
    expect(stripRemoteExecutionHostState(state).changed).toBe(false)
  })

  it('does not report a change for a profile that only carries the empty inert keys', () => {
    const state = getDefaultPersistedState('/home/test')
    state.removedSshTargetTombstones = undefined
    expect(stripRemoteExecutionHostState(state).changed).toBe(false)
  })
})

describe('a local repo that shares its id with a stripped remote repo', () => {
  const TWIN_LOCAL_WT = 'repo-twin::/w/twin'
  const TWIN_LOCAL_WT_UNTAGGED = 'repo-twin::/w/twin-other'
  const TWIN_REMOTE_WT = 'repo-twin::/srv/twin'

  function twinProfile(): PersistedState {
    const state = getDefaultPersistedState('/home/test')
    state.repos = [
      repo({ id: 'repo-twin', path: '/w/twin' }),
      repo({ id: 'repo-twin', path: '/srv/twin', connectionId: 'build-host' })
    ]
    state.worktreeMeta = {
      [TWIN_LOCAL_WT]: fixture({ hostId: 'local', lastActivityAt: 1, createdAt: 1 }),
      [TWIN_LOCAL_WT_UNTAGGED]: fixture({ lastActivityAt: 1, createdAt: 1 }),
      [TWIN_REMOTE_WT]: fixture({ hostId: 'ssh:build-host', lastActivityAt: 1, createdAt: 1 })
    }
    state.worktreeLineageById = {
      [TWIN_LOCAL_WT_UNTAGGED]: fixture({ parentWorktreeId: TWIN_LOCAL_WT })
    }
    state.workspaceLineageByChildKey = {
      [`worktree:${TWIN_LOCAL_WT_UNTAGGED}`]: fixture({
        parentWorkspaceKey: `worktree:${TWIN_LOCAL_WT}`
      })
    }
    state.worktreeMetaByIdentity = {
      'wt2:local:instance-local': fixture({ hostId: 'local' }),
      'wt2:ssh%3Abuild-host:instance-ssh': fixture({ hostId: 'ssh:build-host' })
    }
    state.worktreeIdentityAliases = {
      [`local|${TWIN_LOCAL_WT}`]: ['wt2:local:instance-local'],
      [`ssh:build-host|${TWIN_REMOTE_WT}`]: ['wt2:ssh%3Abuild-host:instance-ssh']
    }
    state.retiredWorktreeNamesByRepo = { 'repo-twin': fixture({ 'old-name': 1 }) }
    state.sparsePresetsByRepo = { 'repo-twin': fixture([{ id: 'preset' }]) }
    return state
  }

  it('keeps its metadata, lineage, aliases, retired names and sparse presets', () => {
    const state = twinProfile()
    stripRemoteExecutionHostState(state)
    expect(state.repos.map((r) => r.path)).toEqual(['/w/twin'])
    expect(Object.keys(state.worktreeMeta).sort()).toEqual(
      [TWIN_LOCAL_WT, TWIN_LOCAL_WT_UNTAGGED].sort()
    )
    expect(Object.keys(state.worktreeLineageById)).toEqual([TWIN_LOCAL_WT_UNTAGGED])
    expect(Object.keys(state.workspaceLineageByChildKey)).toEqual([
      `worktree:${TWIN_LOCAL_WT_UNTAGGED}`
    ])
    expect(state.worktreeIdentityAliases).toEqual({
      [`local|${TWIN_LOCAL_WT}`]: ['wt2:local:instance-local']
    })
    expect(Object.keys(state.retiredWorktreeNamesByRepo ?? {})).toEqual(['repo-twin'])
    expect(Object.keys(state.sparsePresetsByRepo)).toEqual(['repo-twin'])
  })

  it('still reports the remote twin as stripped', () => {
    expect(stripRemoteExecutionHostState(twinProfile()).strippedRepoIds).toEqual(['repo-twin'])
  })

  describe('when the shared worktree key was last written by the remote row', () => {
    const SHARED_WT = 'repo-twin::/w/shared'
    const PARENT_WT = 'repo-twin::/w/parent'

    function sharedKeyProfile(withLocalIdentity: boolean): PersistedState {
      const state = twinProfile()
      state.worktreeMeta[SHARED_WT] = fixture({
        hostId: 'ssh:build-host',
        instanceId: 'instance-ssh',
        comment: 'remote note',
        lastActivityAt: 2,
        createdAt: 2
      })
      state.worktreeLineageById[SHARED_WT] = fixture({ parentWorktreeId: PARENT_WT })
      state.workspaceLineageByChildKey[`worktree:${SHARED_WT}`] = fixture({
        parentWorkspaceKey: `worktree:${PARENT_WT}`
      })
      state.worktreeMetaByIdentity = {
        ...state.worktreeMetaByIdentity,
        'wt2:ssh%3Abuild-host:instance-ssh': fixture({
          hostId: 'ssh:build-host',
          instanceId: 'instance-ssh',
          comment: 'remote note'
        }),
        ...(withLocalIdentity
          ? {
              'wt2:local:instance-shared': fixture({
                hostId: 'local',
                instanceId: 'instance-shared',
                comment: 'local note',
                lastActivityAt: 1,
                createdAt: 1
              })
            }
          : {})
      }
      state.worktreeIdentityAliases = {
        ...state.worktreeIdentityAliases,
        [`ssh:build-host|${SHARED_WT}`]: ['wt2:ssh%3Abuild-host:instance-ssh'],
        ...(withLocalIdentity ? { [`local|${SHARED_WT}`]: ['wt2:local:instance-shared'] } : {})
      }
      return state
    }

    it('restores the local metadata and keeps the local lineage', () => {
      const state = sharedKeyProfile(true)
      stripRemoteExecutionHostState(state)
      expect(state.worktreeMeta[SHARED_WT]).toMatchObject({
        hostId: 'local',
        instanceId: 'instance-shared',
        comment: 'local note'
      })
      expect(state.worktreeLineageById[SHARED_WT]).toEqual({ parentWorktreeId: PARENT_WT })
      expect(state.workspaceLineageByChildKey[`worktree:${SHARED_WT}`]).toEqual({
        parentWorkspaceKey: `worktree:${PARENT_WT}`
      })
      expect(JSON.stringify(state)).not.toContain('remote note')
    })

    it('drops the row and its lineage when no local identity row exists', () => {
      const state = sharedKeyProfile(false)
      stripRemoteExecutionHostState(state)
      expect(state.worktreeMeta[SHARED_WT]).toBeUndefined()
      expect(state.worktreeLineageById[SHARED_WT]).toBeUndefined()
      expect(state.workspaceLineageByChildKey[`worktree:${SHARED_WT}`]).toBeUndefined()
    })
  })

  function legacyAutomation(overrides: Record<string, unknown>): Automation {
    return fixture({
      id: 'a',
      projectId: 'repo-twin',
      executionTargetType: 'local',
      enabled: true,
      ...overrides
    })
  }

  it('pauses a legacy automation of that repo so it cannot start running here, and keeps the record', () => {
    const state = twinProfile()
    state.automations = [
      legacyAutomation({ id: 'legacy' }),
      legacyAutomation({ id: 'captured', runContext: { hostId: 'local', repoId: 'repo-twin' } }),
      legacyAutomation({ id: 'bot', bot: { botId: 'b' } }),
      legacyAutomation({ id: 'other-repo', projectId: 'repo-local' })
    ]
    const result = stripRemoteExecutionHostState(state)
    expect(result.changed).toBe(true)
    expect(state.automations.map((a) => [a.id, a.enabled])).toEqual([
      ['legacy', false],
      ['captured', true],
      ['bot', true],
      ['other-repo', true]
    ])
  })

  it('marks every legacy automation of that repo, an already paused one too, and no other', () => {
    const state = twinProfile()
    state.automations = [
      legacyAutomation({ id: 'on' }),
      legacyAutomation({ id: 'off', enabled: false }),
      legacyAutomation({ id: 'captured', runContext: { hostId: 'local', repoId: 'repo-twin' } }),
      legacyAutomation({ id: 'bot', bot: { botId: 'b' } }),
      legacyAutomation({ id: 'other-repo', projectId: 'repo-local' })
    ]
    stripRemoteExecutionHostState(state)
    expect(state.automations.map((a) => [a.id, a.hostNeedsChoosing === true])).toEqual([
      ['on', true],
      ['off', true],
      ['captured', false],
      ['bot', false],
      ['other-repo', false]
    ])
  })

  it('leaves a legacy automation alone when its repo had no remote twin', () => {
    const state = getDefaultPersistedState('/home/test')
    state.repos = [repo({})]
    state.automations = [legacyAutomation({ projectId: 'repo-local' })]
    expect(stripRemoteExecutionHostState(state).changed).toBe(false)
    expect(state.automations[0]?.enabled).toBe(true)
  })

  it('is idempotent', () => {
    const state = twinProfile()
    state.automations = [legacyAutomation({})]
    stripRemoteExecutionHostState(state)
    expect(stripRemoteExecutionHostState(state).changed).toBe(false)
  })
})

describe('isRemoteExecutionHostRow', () => {
  it('never reads a remote spelling as local', () => {
    expect(isRemoteExecutionHostRow({ connectionId: 'x' })).toBe(true)
    expect(isRemoteExecutionHostRow({ executionHostId: 'ssh:x' })).toBe(true)
    expect(isRemoteExecutionHostRow({ executionHostId: 'runtime:x' })).toBe(true)
    expect(isRemoteExecutionHostRow({ executionHostId: ' ssh: ' })).toBe(true)
    expect(isRemoteExecutionHostRow({ connectionId: null, executionHostId: 'local' })).toBe(false)
    expect(isRemoteExecutionHostRow({})).toBe(false)
  })
})
