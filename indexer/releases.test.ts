import { expect, it } from 'vitest'
import { follow, releaseRepo, type Release } from './releases.ts'
import type { Payload } from './types.ts'

const DIGEST = 'b'.repeat(64)
const payload = (file = 'tool.elf', p: Partial<Payload> = {}): Payload => ({
  id: 'tool',
  name: 'Tool',
  filename: file,
  url: `https://github.com/Dev/Tool/releases/download/v1.2/${file}`,
  source: 'https://github.com/dev/tool',
  description: 'Does a thing.',
  version: 'v1.2',
  category: 'Homebrew',
  last_update: '2026-11-01',
  ...p,
})
const release = (tag: string, ...names: string[]): Release => ({
  tag_name: tag,
  published_at: '2026-12-22T12:45:18Z',
  assets: names.map((name) => ({ name, browser_download_url: `https://github.com/Dev/Tool/releases/download/${tag}/${name}`, digest: `sha256:${DIGEST}` })),
})

it('moves a payload to a newer release with the same file', () => {
  expect(follow(payload(), release('v1.3', 'tool.elf', 'source.zip'))).toEqual({
    ...payload(),
    url: 'https://github.com/Dev/Tool/releases/download/v1.3/tool.elf',
    version: 'v1.3',
    checksum: DIGEST,
    last_update: '2026-12-22T12:45:18Z',
  })
})

it('finds a file named after its version', () => {
  const p = follow(payload('tool-1.2.elf'), release('v1.3', 'tool-1.3.elf'))
  expect([p.filename, p.version]).toEqual(['tool-1.3.elf', 'v1.3'])
})

it("keeps the catalog's version when the release has no such file, isn't newer or has no checksum", () => {
  const p = payload()
  expect(follow(p, release('v1.3', 'other.elf'))).toBe(p)
  expect(follow(p, release('v1.2', 'tool.elf'))).toBe(p)
  expect(follow(p, release('v1.1', 'tool.elf'))).toBe(p)
  const noDigest = release('v1.3', 'tool.elf')
  noDigest.assets[0].digest = null
  expect(follow(p, noDigest)).toBe(p)
})

it("only follows releases of the payload's own repo", () => {
  expect(releaseRepo(payload())).toBe('dev/tool')
  expect(releaseRepo(payload('tool.elf', { source: 'https://github.com/someone/else' }))).toBeUndefined()
  expect(releaseRepo(payload('tool.elf', { url: 'https://example.com/tool.elf' }))).toBeUndefined()
})
