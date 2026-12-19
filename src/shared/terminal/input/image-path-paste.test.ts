import { describe, expect, it } from 'vitest'
import { canPasteImageDropPathRaw } from './image-path-paste'

describe('canPasteImageDropPathRaw', () => {
  it.each([
    'C:\\a\u2018.png',
    'C:\\a\u201B.png',
    'C:\\a\u201C.png',
    'C:\\a\u201E.png',
    'C:\\a\u00A0-x.png',
    'C:\\a\u3000b.png'
  ])(
    'keeps Windows image path %s quoted, since PowerShell reads curly quotes as quotes and Unicode spaces as separators',
    (path) => {
      expect(canPasteImageDropPathRaw(path, 'windows')).toBe(false)
    }
  )

  it('still pastes a plain Windows image path raw', () => {
    expect(canPasteImageDropPathRaw('C:\\shots\\a.png', 'windows')).toBe(true)
  })
})
