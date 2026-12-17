import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { pluginMarketplaceListingSchema } from '../../../shared/plugins/catalog/plugin-marketplace'
import { PluginImageCache } from '../media/plugin-image-cache'
import type * as FetchRound from './plugin-catalog-fetch-round'
import type * as PluginGitRepository from '../installation/plugin-git-repository'

const COMMIT = 'a'.repeat(40)
const CATALOG_URL = 'https://git.example.com/acme/catalog.git'
const git = vi.hoisted(() => ({
  read: vi.fn<() => Promise<{ commit: string; value: unknown }>>(async () => {
    throw new Error('read the catalog again')
  }),
  onDemand: vi.fn(async () => true)
}))
vi.mock('../installation/plugin-git-ref-resolution', () => ({
  resolvePluginGitRefCommit: async () => 'a'.repeat(40)
}))
vi.mock('../installation/plugin-git-repository', async (importOriginal) => ({
  ...(await importOriginal<typeof PluginGitRepository>()),
  readPluginGitCommit: git.read
}))
vi.mock('./plugin-catalog-fetch-round', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchRound>()),
  pluginGitFetchesBlobsOnDemand: git.onDemand
}))

const { fetchPluginMarketplace } = await import('./plugin-marketplace-fetch')

const source = {
  id: '0'.repeat(32),
  source: { kind: 'git' as const, url: CATALOG_URL, ref: 'main' },
  addedAt: 0
}
const cachedSnapshot = {
  schemaVersion: 2 as const,
  sourceId: source.id,
  source: source.source,
  marketplaceCommit: COMMIT,
  fetchedAt: 0,
  marketplace: pluginMarketplaceListingSchema.parse({
    name: 'Catalog',
    owner: 'acme',
    plugins: [
      {
        id: 'acme.tool',
        categories: [],
        source: { kind: 'git', url: 'https://git.example.com/acme/tool.git', ref: 'main' },
        releases: [
          {
            version: '1.0.0',
            commit: COMMIT,
            contentHash: 'b'.repeat(64),
            execution: 'data',
            minimumOrca: '1.0.0',
            images: {
              cover: {
                path: 'c.png',
                alt: 'Cover',
                sha256: 'c'.repeat(64),
                width: 800,
                height: 500
              }
            }
          }
        ]
      }
    ]
  })
}

const dirs: string[] = []
afterEach(async () => {
  vi.clearAllMocks()
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

async function uncachedImageCache(): Promise<{
  cache: PluginImageCache
  has: ReturnType<typeof vi.spyOn>
}> {
  const dir = await mkdtemp(join(tmpdir(), 'orca-fetch-unchanged-'))
  dirs.push(dir)
  const cache = new PluginImageCache(dir)
  return { cache, has: vi.spyOn(cache, 'has') }
}

it('reads an unchanged catalog again when a listed image is missing from the cache', async () => {
  const { cache } = await uncachedImageCache()
  git.read.mockResolvedValueOnce({
    commit: COMMIT,
    value: { marketplace: cachedSnapshot.marketplace, images: [] }
  })
  const fetched = await fetchPluginMarketplace(source, { cachedSnapshot, imageCache: cache })
  expect(git.read).toHaveBeenCalledTimes(1)
  expect(fetched.marketplace).toBe(cachedSnapshot.marketplace)
})

it('keeps an unchanged catalog when every listed image is cached', async () => {
  const { cache, has } = await uncachedImageCache()
  has.mockResolvedValue(true)
  const fetched = await fetchPluginMarketplace(source, { cachedSnapshot, imageCache: cache })
  expect(fetched.marketplace).toBe(cachedSnapshot.marketplace)
  expect(git.read).not.toHaveBeenCalled()
})
