import { describe, expect, it } from 'vitest'
import { canPasteImageDropPathRaw } from './image-path-paste'

describe('canPasteImageDropPathRaw', () => {
  it.each(['C:\\a\u2018.png', 'C:\\c\u2019.png', 'C:\\a\u201C.png', 'C:\\a\u201D.png'])(
    'keeps Windows image path %s quoted, since PowerShell reads curly quotes as quotes',
    (path) => {
      expect(canPasteImageDropPathRaw(path, 'windows')).toBe(false)
    }
  )

  it('still pastes a plain Windows image path raw', () => {
    expect(canPasteImageDropPathRaw('C:\\shots\\a.png', 'windows')).toBe(true)
  })
})
