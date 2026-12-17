import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const siteRoot = path.resolve(import.meta.dirname, '..')
const contentRoot = path.join(siteRoot, 'content', 'docs')
const publicRoot = path.join(siteRoot, 'public')

async function read(relativePath) {
  return readFile(path.join(siteRoot, relativePath), 'utf8')
}

async function walkFiles(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walkFiles(absolutePath, extension)))
    } else if (!extension || entry.name.endsWith(extension)) {
      files.push(absolutePath)
    }
  }
  return files
}

function publicPathExists(urlPath) {
  const pathname = urlPath.split('#', 1)[0].split('?', 1)[0]
  return existsSync(path.join(publicRoot, pathname.replace(/^\//, '')))
}

function isStillImagePath(urlPath) {
  return /\.(?:gif|jpe?g|png|webp|svg|ico)$/i.test(urlPath.split(/[?#]/, 1)[0])
}

test('docs content and navigation metadata are discoverable', async () => {
  const pages = await walkFiles(contentRoot, '.mdx')
  assert.ok(pages.length > 0, 'expected docs content pages')

  const navigationFiles = await walkFiles(contentRoot, 'meta.json')
  assert.ok(navigationFiles.length > 0, 'expected navigation metadata')
  for (const file of navigationFiles) {
    const metadata = JSON.parse(await readFile(file, 'utf8'))
    assert.ok(metadata.title, `navigation title missing in ${file}`)
    assert.ok(Array.isArray(metadata.pages), `navigation pages missing in ${file}`)
  }
})

test('every local image URL referenced by docs resolves in public assets', async () => {
  const files = await walkFiles(contentRoot, '.mdx')
  const localUrls = new Set()
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    for (const match of content.matchAll(
      /(?:src|href)=['"](\/docs\/[^'"\s)]+)|\]\((\/docs\/[^)\s]+)\)/g
    )) {
      const url = match[1] ?? match[2]
      if (isStillImagePath(url)) {
        localUrls.add(url)
      }
    }
  }

  assert.ok(localUrls.size > 0, 'expected docs to reference at least one local image')
  for (const url of localUrls) {
    assert.ok(publicPathExists(url), `${url} is referenced but missing from public/`)
  }
})

test('docs content does not link to routes that only exist on the marketing site', async () => {
  const files = await walkFiles(contentRoot, '.mdx')
  assert.ok(files.length > 0, 'expected docs content pages')
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    for (const match of content.matchAll(/\]\((\/(?!docs(?:\/|[)#]))[^)\s]+)\)/g)) {
      assert.fail(`${path.relative(siteRoot, file)} links to an unhosted local route: ${match[1]}`)
    }
  }
})

test('docs content links only to pages that exist', async () => {
  const files = await walkFiles(contentRoot, '.mdx')
  for (const file of files) {
    const content = await readFile(file, 'utf8')
    for (const match of content.matchAll(/\]\((\/docs(?:\/[^)\s#?]*)?)[#?)]/g)) {
      const slug = match[1].replace(/^\/docs\/?/, '')
      const exists =
        slug === ''
          ? existsSync(path.join(contentRoot, 'index.mdx'))
          : existsSync(path.join(contentRoot, `${slug}.mdx`)) ||
            existsSync(path.join(contentRoot, slug, 'index.mdx'))
      assert.ok(exists, `${path.relative(siteRoot, file)} links to a missing page: ${match[1]}`)
    }
  }
})

test('GIF media helpers resolve poster and video variants from the media base', async () => {
  const media = await import(pathToFileURL(path.join(siteRoot, 'src', 'lib', 'demoMedia.mjs')).href)
  const posterUrl = media.posterFor('/docs/tab-split.gif')
  const videoUrl = media.videoFor('/docs/tab-split.gif')
  assert.match(posterUrl, /\/posters\/tab-split\.jpg$/)
  assert.match(videoUrl, /\/videos\/tab-split\.mp4$/)
  assert.equal(
    path.posix.dirname(posterUrl).replace(/\/posters$/, ''),
    path.posix.dirname(videoUrl).replace(/\/videos$/, '')
  )
})

test('OG image fonts ship with their required third-party notice', async () => {
  for (const filename of ['Geist-Regular.ttf', 'Geist-Bold.ttf', 'Geist-Variable.woff2']) {
    assert.ok(
      existsSync(path.join(siteRoot, 'src', 'assets', 'fonts', filename)),
      `missing font: ${filename}`
    )
  }

  const notice = await read('THIRD_PARTY_NOTICES.md')
  assert.match(notice, /SIL OPEN FONT LICENSE Version 1\.1/)
  assert.match(notice, /Copyright \(c\) 2023 Vercel/)
})
