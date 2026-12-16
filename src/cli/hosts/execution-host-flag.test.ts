import { expect, it } from 'vitest'
import { parseHostFlag } from './execution-host-flag'

it('accepts only the local host and refuses removed remote hosts', () => {
  expect(parseHostFlag(new Map())).toBeUndefined()
  expect(parseHostFlag(new Map([['host', 'local']]))?.kind).toBe('local')
  for (const host of ['ssh:devbox', 'runtime:env-1', 'ssh:', 'runtime:', 'nonsense']) {
    expect(() => parseHostFlag(new Map([['host', host]]))).toThrowError(
      expect.objectContaining({ code: 'invalid_argument' })
    )
  }
})
