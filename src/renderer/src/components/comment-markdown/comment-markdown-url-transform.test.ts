import { describe, expect, it } from 'vitest'
import { commentMarkdownUrlTransform } from './comment-markdown-sanitize'

const IMAGE = { type: 'element', tagName: 'img', properties: {}, children: [] } as const

function imageSrc(src: string): string | null | undefined {
  return commentMarkdownUrlTransform(src, 'src', { ...IMAGE, children: [] })
}

describe('an image source in untrusted markdown', () => {
  it.each([
    '//evil.example/share/a.png',
    '\\\\evil.example\\share\\a.png',
    '/\\evil.example/share/a.png',
    ' /\t/evil.example/share/a.png',
    '////evil.example/share/a.png',
    'file://evil.example/share/a.png'
  ])('cannot name a file share: %j', (src) => {
    expect(imageSrc(src)).toBe('')
  })

  it.each(['https://example.com/a.png', '/uploads/a.png', 'img/a.png'])('keeps %s', (src) => {
    expect(imageSrc(src)).toBe(src)
  })
})
