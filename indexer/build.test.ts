import { describe, expect, it } from 'vitest'
import { build, keyIcons, repoKey, report } from './build.ts'
import type { List, Payload, Repo } from './types.ts'

const payload = (p: Partial<Payload>): Payload => ({
  id: 'haul',
  name: 'Haul',
  filename: 'haul.elf',
  url: 'https://github.com/Dang3rZone/Haul/releases/download/v2.1.0/haul.elf',
  source: 'https://github.com/dang3rzone/haul',
  description: 'Storage manager',
  version: 'v2.1.0',
  category: 'Utilities & Tools',
  last_update: '2026-12-17T16:40:24+08:00',
  ...p,
})

const NOW = Date.parse('2026-12-17')
const repo = (stars: number, lastCommit = '2026-12-10T00:00:00Z'): Repo => ({ stars, lastCommit })
const repos = new Map([
  ['dang3rzone/haul', repo(122)],
  ['phantomptr/ps5upload', repo(300)],
  ['someone/tiny', repo(10)],
  ['someone/stale', repo(400, '2026-08-01T00:00:00Z')],
  ['someone/resting', repo(10, '2026-10-01T00:00:00Z')],
  ['someone/gone-quiet', repo(10, '2026-08-01T00:00:00Z')],
])
const lists: List[] = [
  { id: 'curated', name: 'Crate', file: 'payloads.json', minStars: 50, activeDays: Infinity },
  { id: 'love', name: 'Crate: needs love', file: 'love.json', minStars: 0, activeDays: 90 },
]
const run = (atlas: Payload[], mirror: Payload[] = [], other: Payload[] = []) =>
  build(
    [
      { id: 'atlas', url: '', trusted: true, payloads: atlas },
      { id: 'mirror', url: '', trusted: true, payloads: mirror },
      { id: 'other', url: '', payloads: other },
    ],
    repos,
    lists,
    NOW,
  )

describe('repoKey', () => {
  it('reads owner/repo from release and repo URLs, lowercased', () => {
    expect(repoKey('https://github.com/phantomptr/ps5upload/releases')).toBe('phantomptr/ps5upload')
    expect(repoKey('https://github.com/Dang3rZone/Haul.git')).toBe('dang3rzone/haul')
    expect(repoKey('https://example.com/payload')).toBeUndefined()
  })
})

describe('build', () => {
  it('puts each payload in the first list it fits and explains every drop', () => {
    const { kept, dropped } = run([
      payload({}),
      payload({ id: 'tiny', source: 'https://github.com/someone/tiny' }),
      payload({ id: 'stale', source: 'https://github.com/someone/stale' }),
      payload({ id: 'resting', source: 'https://github.com/someone/resting' }),
      payload({ id: 'gone-quiet', source: 'https://github.com/someone/gone-quiet' }),
      payload({ id: 'offsite', source: 'https://example.com/offsite' }),
      payload({ id: 'renamed', source: 'https://github.com/someone/renamed' }),
    ])
    expect(kept.map((p) => [p.id, p.crate])).toEqual([
      ['haul', { list: 'curated', stars: 122, last_commit: '2026-12-10' }],
      ['resting', { list: 'love', stars: 10, last_commit: '2026-10-01' }],
      ['stale', { list: 'curated', stars: 400, last_commit: '2026-08-01' }],
      ['tiny', { list: 'love', stars: 10, last_commit: '2026-12-10' }],
    ])
    expect(dropped).toEqual([
      'gone-quiet: 10 stars, last commit 2026-08-01',
      'offsite: no GitHub source',
      'renamed: repo not found',
    ])
  })

  it('merges duplicate ids across sources, keeping the newer version', () => {
    const { kept } = run(
      [payload({ id: 'ps5upload', source: 'https://github.com/phantomptr/ps5upload', version: 'v13.1.39' })],
      [payload({ id: 'ps5upload', source: 'https://github.com/phantomptr/ps5upload/releases', version: '13.1.40' })],
    )
    expect(kept.map((p) => p.version)).toEqual(['13.1.40'])
  })

  it("takes a newer release from an author's own source over the trusted catalogs", () => {
    const own = payload({
      url: 'https://github.com/Dang3rZone/Haul/releases/download/v2.4.2/haul.elf',
      source: 'https://github.com/Dang3rZone/Haul',
      version: '2.4.2',
      checksum: '8967258fd0b5dccecc8c16126179a649dfe43e7bca6ebc948f5978b6bc7b7b61',
    })
    const { kept } = run([payload({ version: 'v2.4.0' })], [], [own])
    expect(kept.map((p) => [p.version, p.url])).toEqual([['2.4.2', own.url]])
  })

  it('takes icons from any source by id, then by repo', () => {
    const { kept } = run(
      [payload({}), payload({ id: 'haul-lite' })],
      [payload({ version: 'v1.0.0', icon_key: 'by-id' }), payload({ id: 'haul-old', version: 'v1.0.0', icon_key: 'by-repo' })],
    )
    expect(Object.fromEntries(kept.map((p) => [p.id, p.icon_key]))).toEqual({
      haul: 'by-id',
      'haul-lite': 'by-id',
      'haul-old': 'by-repo',
    })
  })

  it('gives each category one spelling: Other when missing, known typos fixed, case and spaces ignored', () => {
    const { kept } = run([
      payload({ id: 'a', category: undefined as unknown as string }),
      payload({ id: 'b', category: 'Hmebrew' }),
      payload({ id: 'c', category: 'Utilities & Tools' }),
      payload({ id: 'd', category: ' utilities & tools ' }),
    ])
    expect(kept.map((p) => p.category)).toEqual(['Other', 'Homebrew', 'Utilities & Tools', 'Utilities & Tools'])
  })

  it('writes last_update as the date Payload Manager expects', () => {
    const { kept } = run([payload({}), payload({ id: 'dotted', last_update: '22.08.2026' })])
    expect(kept.map((p) => p.last_update)).toEqual(['2026-08-22', '2026-12-17'])
  })

  it('keeps entries from untrusted sources only when the download is a release of the same repo', () => {
    const { kept, dropped } = run([], [], [
      payload({}),
      payload({ id: 'swapped', url: 'https://github.com/evil/fork/releases/download/v1/haul.elf' }),
      payload({ id: 'hosted', url: 'https://example.com/haul.elf' }),
    ])
    expect(kept.map((p) => p.id)).toEqual(['haul'])
    expect(dropped).toEqual([
      "swapped: download not from its repo's releases in other",
      "hosted: download not from its repo's releases in other",
    ])
  })

  it('keeps one entry per file when sources list it under different ids', () => {
    const sum = 'f'.repeat(64)
    const { kept, dropped } = run(
      [payload({ checksum: sum })],
      [],
      [payload({ id: 'haul-stable', checksum: sum }), payload({ id: 'haul-lite', checksum: 'a'.repeat(64) })],
    )
    expect(kept.map((p) => p.id)).toEqual(['haul', 'haul-lite'])
    expect(dropped).toEqual(['haul-stable: same file as haul'])
  })

  it('merges a stable entry without an id with the same payload listed elsewhere, newer version first', () => {
    const { kept } = run(
      [payload({ version: 'v2.1.0', checksum: 'a'.repeat(64) })],
      [],
      [payload({ id: '', name: 'Haul (stable)', version: 'v2.2.0', checksum: 'b'.repeat(64) }), payload({ id: '', name: 'Haul (Lite, stable)' })],
    )
    expect(kept.map((p) => [p.id, p.version])).toEqual([['haul', 'v2.2.0'], ['haul-lite', 'v2.1.0']])
  })

  it('names entries without an id after their name and accepts a missing checksum', () => {
    const { kept } = run([], [], [payload({ id: '', name: 'Haul Lite!' })])
    expect(kept.map((p) => [p.id, p.checksum])).toEqual([['haul-lite', undefined]])
  })

  it('drops entries missing a required field or with a malformed checksum', () => {
    const { kept, dropped } = run([payload({ checksum: 'abc' }), payload({ id: 'nameless', name: '' })])
    expect(kept).toEqual([])
    expect(dropped).toEqual(['haul: invalid entry in atlas', 'nameless: invalid entry in atlas'])
  })
})

describe('keyIcons', () => {
  it('keys icons by content and drops keys with no icon', () => {
    const into = new Map<string, string>()
    const out = keyIcons([payload({ icon_key: 'a' }), payload({ id: 'b', icon_key: 'b' }), payload({ id: 'c', icon_key: 'missing' })], { a: 'data:x', b: 'data:x' }, into)
    expect(out[0].icon_key).toBe(out[1].icon_key)
    expect(out[2].icon_key).toBeUndefined()
    expect([...into.values()]).toEqual(['data:x'])
  })
})

describe('report', () => {
  it('lists the sources, the rules with their numbers and every drop', () => {
    const sources = [{ id: 'atlas', url: 'https://a', trusted: true, payloads: [payload({})] }, { id: 'other', url: 'https://b', payloads: [] }]
    const { kept, dropped } = build(sources, repos, lists, NOW)
    expect(report(sources, lists, kept, dropped, new Date(NOW))).toEqual({
      built: '2026-12-17T00:00:00.000Z',
      sources: [
        { id: 'atlas', url: 'https://a', trusted: true, entries: 1 },
        { id: 'other', url: 'https://b', trusted: false, entries: 0 },
      ],
      lists: [
        { id: 'curated', minStars: 50, activeDays: null, kept: 1 },
        { id: 'love', minStars: 0, activeDays: 90, kept: 0 },
      ],
      dropped: [],
    })
  })
})
