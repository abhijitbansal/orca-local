import type { Repo } from '../../../../../../shared/repository/repo-types'
import { isGitRepoKind } from '../../../../../../shared/repository/repo-kind'
import { translate } from '@/i18n/i18n'
import type { Translate } from '@/i18n/use-translate'

export type RepoHeaderCreateState = {
  tooltip: string
  ariaLabel: string
}

export function getRepoHeaderCreateState(
  input: {
    repo: Repo
    label: string
  },
  t: Translate = translate
): RepoHeaderCreateState {
  if (!isGitRepoKind(input.repo)) {
    const label = t(
      'auto.components.sidebar.repo.header.create.state.62e71f2d5d',
      'Create workspace for {{value0}}',
      { value0: input.label }
    )
    return { tooltip: label, ariaLabel: label }
  }

  const label = t(
    'auto.components.sidebar.repo.header.create.state.992cfbc44b',
    'Create new worktree for {{value0}}',
    { value0: input.label }
  )
  return { tooltip: label, ariaLabel: label }
}
