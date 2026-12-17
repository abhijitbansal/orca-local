import { describe, expect, it } from 'vitest'
import {
  getMarkdownPreviewImageOpenTarget,
  getMarkdownPreviewImageSrc,
  isImageSrcOnForeignFileHost,
  resolveImageAbsolutePath
} from './markdown-preview-links'

const LOCAL_DOC = '/docs/readme.md'
const UNC_DOC = '\\\\fileserver\\team\\readme.md'

describe('an image that names another computer', () => {
  it.each(['file://evil.example/share/a.png', '//evil.example/share/a.png'])(
    'is dropped from a local document: %s',
    (src) => {
      expect(getMarkdownPreviewImageSrc(src, LOCAL_DOC)).toBeUndefined()
      expect(getMarkdownPreviewImageOpenTarget(src, LOCAL_DOC)).toBeNull()
      expect(resolveImageAbsolutePath(src, LOCAL_DOC)).toBeNull()
      expect(isImageSrcOnForeignFileHost(src, LOCAL_DOC)).toBe(true)
    }
  )

  it('keeps local file images and relative images', () => {
    expect(getMarkdownPreviewImageSrc('file:///docs/a.png', LOCAL_DOC)).toBe('file:///docs/a.png')
    expect(getMarkdownPreviewImageSrc('file://localhost/docs/a.png', LOCAL_DOC)).toBe(
      'file:///docs/a.png'
    )
    expect(getMarkdownPreviewImageSrc('img/a.png', LOCAL_DOC)).toBe('file:///docs/img/a.png')
    expect(isImageSrcOnForeignFileHost('img/a.png', LOCAL_DOC)).toBe(false)
  })

  it('keeps an image on the same share as a document that lives there, and drops one on another host', () => {
    expect(getMarkdownPreviewImageSrc('img/a.png', UNC_DOC)).toBe(
      'file://fileserver/team/img/a.png'
    )
    expect(resolveImageAbsolutePath('img/a.png', UNC_DOC)).toBe('//fileserver/team/img/a.png')
    expect(getMarkdownPreviewImageSrc('file://other/share/a.png', UNC_DOC)).toBeUndefined()
    expect(isImageSrcOnForeignFileHost('file://other/share/a.png', UNC_DOC)).toBe(true)
  })

  it('keeps images of a WSL document reached by either distro host name', () => {
    const wslDoc = '\\\\wsl.localhost\\Ubuntu\\home\\me\\readme.md'
    expect(isImageSrcOnForeignFileHost('file://wsl$/Ubuntu/home/me/a.png', wslDoc)).toBe(false)
    expect(isImageSrcOnForeignFileHost('file://wsl.localhost/Ubuntu/a.png', LOCAL_DOC)).toBe(false)
  })

  it('does not touch http images', () => {
    expect(getMarkdownPreviewImageSrc('https://example.com/a.png', LOCAL_DOC)).toBe(
      'https://example.com/a.png'
    )
  })
})
