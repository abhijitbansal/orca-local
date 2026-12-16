import type { Repo } from '../../../shared/repository/repo-types'
import type { OrcaHooks } from '../../../shared/workspace-setup/orca-yaml-hook-types'
import type { WorkspaceHookOwner } from '../../../shared/workspace-setup/hooks/workspace-hook-owner'
import type { SetupHooksCreateSource } from '../../../shared/worktree/setup-hooks-create-source'
import type { RuntimeRepositoryHooksCommands } from './runtime-repository-hooks-commands'
import type { RuntimeRepositoryIssueCommand } from './runtime-repository-issue-command'

export type RuntimeRepositoryHooksSurface = Pick<
  RuntimeRepositoryHooksCommands,
  'getRepoHooks' | 'checkRepoHooks' | 'inspectRepoSetupScriptImports'
>
export type RuntimeRepositoryIssueCommandSurface = Pick<
  RuntimeRepositoryIssueCommand,
  'read' | 'write'
>

type LazyRepositoryHooksCommandsDeps<TRepo extends WorkspaceHookOwner> = {
  resolveRepo: (selector: string) => Promise<TRepo>
  resolveProjectGroupOwner?: (groupId: string) => WorkspaceHookOwner | null
  readCreateSourceHooks: (
    repo: TRepo,
    source: SetupHooksCreateSource
  ) => Promise<{ hooks: OrcaHooks | null } | undefined>
}

export class LazyRuntimeRepositoryHooksCommands<
  TRepo extends WorkspaceHookOwner = Repo
> implements RuntimeRepositoryHooksSurface {
  private instancePromise: Promise<RuntimeRepositoryHooksCommands<TRepo>> | null = null

  constructor(private readonly deps: LazyRepositoryHooksCommandsDeps<TRepo>) {}

  private load(): Promise<RuntimeRepositoryHooksCommands<TRepo>> {
    return (this.instancePromise ??= import('./runtime-repository-hooks-commands')
      .then(({ RuntimeRepositoryHooksCommands: Ctor }) => new Ctor<TRepo>(this.deps))
      .catch((error: unknown) => {
        this.instancePromise = null
        throw error
      }))
  }

  getRepoHooks: RuntimeRepositoryHooksSurface['getRepoHooks'] = async (...args) =>
    (await this.load()).getRepoHooks(...args)

  checkRepoHooks: RuntimeRepositoryHooksSurface['checkRepoHooks'] = async (...args) =>
    (await this.load()).checkRepoHooks(...args)

  inspectRepoSetupScriptImports: RuntimeRepositoryHooksSurface['inspectRepoSetupScriptImports'] =
    async (...args) => (await this.load()).inspectRepoSetupScriptImports(...args)
}

export class LazyRuntimeRepositoryIssueCommand implements RuntimeRepositoryIssueCommandSurface {
  private instancePromise: Promise<RuntimeRepositoryIssueCommand> | null = null

  constructor(
    private readonly deps: ConstructorParameters<typeof RuntimeRepositoryIssueCommand>[0]
  ) {}

  private load(): Promise<RuntimeRepositoryIssueCommand> {
    return (this.instancePromise ??= import('./runtime-repository-issue-command')
      .then(({ RuntimeRepositoryIssueCommand: Ctor }) => new Ctor(this.deps))
      .catch((error: unknown) => {
        this.instancePromise = null
        throw error
      }))
  }

  read: RuntimeRepositoryIssueCommandSurface['read'] = async (...args) =>
    (await this.load()).read(...args)

  write: RuntimeRepositoryIssueCommandSurface['write'] = async (...args) =>
    (await this.load()).write(...args)
}
