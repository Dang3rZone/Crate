import { describe, expect, it } from 'vitest'
import { build, repoKey } from './build.ts'
import type { Payload } from './types.ts'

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

const stars = new Map([['dang3rzone/haul', 122], ['phantomptr/ps5upload', 300], ['someone/tiny', 10]])

describe('repoKey', () => {
  it('reads owner/repo from release and repo URLs, lowercased', () => {
    expect(repoKey('https://github.com/phantomptr/ps5upload/releases')).toBe('phantomptr/ps5upload')
    expect(repoKey('https://github.com/Dang3rZone/Haul.git')).toBe('dang3rzone/haul')
    expect(repoKey('https://example.com/payload')).toBeUndefined()
  })
})

describe('build', () => {
  it('keeps payloads at or above the gate and explains every drop', () => {
    const { kept, dropped } = build(
      [
        payload({}),
        payload({ id: 'tiny', source: 'https://github.com/someone/tiny' }),
        payload({ id: 'offsite', source: 'https://example.com/offsite' }),
        payload({ id: 'renamed', source: 'https://github.com/someone/renamed' }),
      ],
      [],
      stars,
      50,
    )
    expect(kept.map((p) => [p.id, p.stars])).toEqual([['haul', 122]])
    expect(dropped).toEqual(['tiny: 10 stars', 'offsite: no GitHub source', 'renamed: repo not found'])
  })

  it('merges duplicate ids across sources, keeping the newer version', () => {
    const { kept } = build(
      [payload({ id: 'ps5upload', source: 'https://github.com/phantomptr/ps5upload', version: 'v13.1.39' })],
      [payload({ id: 'ps5upload', source: 'https://github.com/phantomptr/ps5upload/releases', version: '13.1.40' })],
      stars,
      50,
    )
    expect(kept.map((p) => p.version)).toEqual(['13.1.40'])
  })

  it('takes icons from the mirror by id, then by repo', () => {
    const { kept } = build(
      [payload({}), payload({ id: 'haul-lite' })],
      [payload({ version: 'v1.0.0', icon_key: 'by-id' }), payload({ id: 'haul-old', version: 'v1.0.0', icon_key: 'by-repo' })],
      stars,
      50,
    )
    expect(Object.fromEntries(kept.map((p) => [p.id, p.icon_key]))).toEqual({
      haul: 'by-id',
      'haul-lite': 'by-repo',
      'haul-old': 'by-repo',
    })
  })

  it('cuts last_update to the date Payload Manager expects', () => {
    expect(build([payload({})], [], stars, 50).kept[0].last_update).toBe('2026-12-17')
  })
})
