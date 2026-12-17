import { describe, expect, it } from 'vitest'
import { isTopLevelView } from './top-level-view'
import { parseRightSidebarTab } from './window-chrome-ui-state-parse'

describe('saved values for removed screens', () => {
  it.each(['checks', 'pr-checks'])('drops the removed right sidebar tab %s', (value) => {
    expect(parseRightSidebarTab(value)).toBeUndefined()
  })

  it('does not accept the removed Tasks view as an active view', () => {
    expect(isTopLevelView('tasks')).toBe(false)
  })

  it('keeps a current right sidebar tab', () => {
    expect(parseRightSidebarTab('source-control')).toBe('source-control')
  })
})
