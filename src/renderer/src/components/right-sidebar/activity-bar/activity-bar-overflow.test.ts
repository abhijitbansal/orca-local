import { expect, it } from 'vitest'
import { getTopActivityBarLayout } from './activity-bar-overflow'

it('holds room for a More button that carries a hidden active tab', () => {
  const items = [
    { id: 'explorer' as const, title: 'Explorer' },
    { id: 'bot-activity' as const, title: 'Activity' },
    { id: 'vault' as const, title: 'Agents' }
  ]
  const fits = getTopActivityBarLayout(items, 110, 'plugin:test/panel', 0)
  expect(fits.overflowItems).toEqual([])
  const reserved = getTopActivityBarLayout(items, 110, 'plugin:test/panel', 0, undefined, true)
  expect(reserved.visibleItems.map((item) => item.id)).toEqual(['explorer', 'bot-activity'])
  expect(reserved.overflowItems.map((item) => item.id)).toEqual(['vault'])
})

it('keeps the More slot for a hidden active tab in a six-icon 228px strip', () => {
  const items = [
    { id: 'explorer' as const, title: 'Explorer' },
    { id: 'vault' as const, title: 'Agents' },
    { id: 'workspaces' as const, title: 'Worktrees' },
    { id: 'bot-chats' as const, title: 'Chats' },
    { id: 'source-control' as const, title: 'Source Control' },
    { id: 'bot-activity' as const, title: 'Activity' }
  ]
  const allFit = getTopActivityBarLayout(items, 228, 'plugin:test/panel', 8)
  expect(allFit.visibleItems.map((item) => item.id)).toHaveLength(6)
  const withMore = getTopActivityBarLayout(items, 228, 'plugin:test/panel', 8, undefined, true)
  expect(withMore.visibleItems.map((item) => item.id)).toEqual([
    'explorer',
    'vault',
    'workspaces',
    'bot-chats',
    'source-control'
  ])
  expect(withMore.overflowItems.map((item) => item.id)).toEqual(['bot-activity'])
})

const FIVE_ICONS = [
  { id: 'explorer' as const, title: 'Explorer' },
  { id: 'vault' as const, title: 'Agents' },
  { id: 'workspaces' as const, title: 'Worktrees' },
  { id: 'bot-chats' as const, title: 'Chats' },
  { id: 'source-control' as const, title: 'Source Control' }
]

it('reserves the strip padding with More when a hidden active tab forces it at the boundary', () => {
  // Five 36px icons + 32px More + 8px padding need 220px.
  const fitsWithMore = getTopActivityBarLayout(
    FIVE_ICONS,
    220,
    'plugin:test/panel',
    8,
    undefined,
    true
  )
  expect(fitsWithMore.visibleItems).toHaveLength(5)
  expect(fitsWithMore.overflowItems).toEqual([])
  const tooNarrow = getTopActivityBarLayout(
    FIVE_ICONS,
    215,
    'plugin:test/panel',
    8,
    undefined,
    true
  )
  expect(tooNarrow.visibleItems.length).toBeLessThan(5)
  expect(tooNarrow.overflowItems.length).toBeGreaterThan(0)
})

it('reserves the strip padding in the ordinary overflow allocation', () => {
  // Six 36px icons + 8px padding need 224px; at 220px the 5th icon would leave no room for More.
  const six = [...FIVE_ICONS, { id: 'bot-activity' as const, title: 'Activity' }]
  const tight = getTopActivityBarLayout(six, 215, 'explorer', 8)
  expect(tight.visibleItems.length).toBe(4)
  expect(tight.overflowItems.length).toBe(2)
  const fiveFit = getTopActivityBarLayout(six, 220, 'explorer', 8)
  expect(fiveFit.visibleItems.length).toBe(5)
  expect(fiveFit.overflowItems.map((item) => item.id)).toEqual(['bot-activity'])
})
