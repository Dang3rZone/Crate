import { describe, expect, it } from 'vitest'
import { build, repoKey } from './build.ts'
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
  checksum: 'ff4b',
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
const run = (atlas: Payload[], mirror: Payload[] = []) => build(atlas, mirror, repos, lists, NOW)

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

  it('takes icons from the mirror by id, then by repo', () => {
    const { kept } = run(
      [payload({}), payload({ id: 'haul-lite' })],
      [payload({ version: 'v1.0.0', icon_key: 'by-id' }), payload({ id: 'haul-old', version: 'v1.0.0', icon_key: 'by-repo' })],
    )
    expect(Object.fromEntries(kept.map((p) => [p.id, p.icon_key]))).toEqual({
      haul: 'by-id',
      'haul-lite': 'by-repo',
      'haul-old': 'by-repo',
    })
  })

  it('cuts last_update to the date Payload Manager expects', () => {
    expect(run([payload({})]).kept[0].last_update).toBe('2026-12-17')
  })
})
