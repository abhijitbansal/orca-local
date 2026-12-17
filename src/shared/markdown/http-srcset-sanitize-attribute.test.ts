import { describe, expect, it } from 'vitest'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize from 'rehype-sanitize'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { commentMarkdownSanitizeSchema } from './comment-markdown-sanitize-schema'

function sanitizedPicture(srcset: string): string {
  const markdown = `<picture><source srcset="${srcset}"><img src="x.png"></picture>`
  const processor = unified()
    .use(remarkParse)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize, commentMarkdownSanitizeSchema)
  return JSON.stringify(processor.runSync(processor.parse(markdown)))
}

describe('a picture source in untrusted markdown', () => {
  it.each([
    'file://evil.example/share/a.png',
    '//evil.example/share/a.png',
    '\\\\evil.example\\share\\a.png',
    'https://example.com/a.png 1x, file://evil.example/share/a.png 2x'
  ])('cannot name a file share: %s', (srcset) => {
    const tree = sanitizedPicture(srcset)
    expect(tree).not.toContain('evil.example')
    expect(tree).toContain('"src":"x.png"')
  })

  it('keeps http sources', () => {
    expect(
      sanitizedPicture('https://example.com/a.png 1x, https://example.com/b.png 2x')
    ).toContain('https://example.com/b.png 2x')
  })
})
