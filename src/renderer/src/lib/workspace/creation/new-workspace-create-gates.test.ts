import { describe, expect, it } from 'vitest'
import { getQuickComposerCreateDisabled } from './new-workspace-create-gates'

describe('a pasted Jira issue URL as the workspace name', () => {
  it('does not disable Create: it is plain text here', () => {
    expect(
      getQuickComposerCreateDisabled({
        repoId: 'repo-1',
        workspaceSeedName: 'https://example.atlassian.net/browse/ABC-1',
        creating: false,
        selectedRepoRequiresConnection: false,
        sparseError: null
      })
    ).toBe(false)
  })
})
