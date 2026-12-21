// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { DEFAULT_QUERY, type Entry, readQuery, releaseOf, repoUrl, select, writeQuery } from './catalog.ts'

const entry = (id: string, p: Partial<Entry> = {}): Entry => ({
  id,
  name: id,
  filename: `${id}.elf`,
  url: '',
  source: '',
  description: '',
  version: 'v1',
  category: 'Tools',
  last_update: '2026-12-01',
  crate: { list: 'curated', stars: 100, last_commit: '2026-12-01' },
  ...p,
})

it('matches every word across name, description, category and author', () => {
  const payloads = [
    entry('ftpsrv', { description: 'File transfer over FTP', author: 'john' }),
    entry('klogsrv', { description: 'Kernel log over the network' }),
  ]
  const ids = (q: string) => select(payloads, { ...DEFAULT_QUERY, q }).map((p) => p.id)
  expect(ids('transfer john')).toEqual(['ftpsrv'])
  expect(ids('over')).toEqual(['ftpsrv', 'klogsrv'])
  expect(ids('transfer kernel')).toEqual([])
})

it('sorts by last update, newest first', () => {
  const payloads = [entry('old', { last_update: '2026-01-01' }), entry('new', { last_update: '2026-12-01' })]
  expect(select(payloads, { ...DEFAULT_QUERY, sort: 'updated' }).map((p) => p.id)).toEqual(['new', 'old'])
})

it('collects what was added or updated in the last 30 days across every list, newest first', () => {
  vi.useFakeTimers({ now: new Date('2026-12-31T12:00:00Z') })
  const dated = (id: string, first_seen: string, last_update: string, list = 'curated') =>
    entry(id, { last_update, crate: { list, stars: 100, last_commit: '2026-12-01', first_seen } })
  const payloads = [
    dated('edge', '2026-12-01', '2026-06-01'),
    dated('quiet', '2026-11-30', '2026-11-30'),
    dated('updated', '2026-10-30', '2026-12-30', 'love'),
    dated('added', '2026-12-31', '2026-06-01'),
    dated('added-then-updated', '2026-12-05', '2026-12-20'),
  ]
  const ids = select(payloads, { ...DEFAULT_QUERY, list: 'news' }).map((p) => p.id)
  expect(ids).toEqual(['added', 'updated', 'added-then-updated', 'edge'])
  vi.useRealTimers()
})

it('round-trips the query through the URL and ignores values it does not know', () => {
  const query = { list: 'love', open: 'haul', q: 'ftp server', category: 'Networking', minStars: 100, sort: 'name' as const }
  expect(readQuery(writeQuery(query))).toEqual(query)
  expect(readQuery('?list=nope&sort=nope&stars=lots')).toEqual(DEFAULT_QUERY)
  expect(writeQuery(DEFAULT_QUERY)).toBe('')
})

it('links to the repo front page, where the Star button is', () => {
  expect(repoUrl('https://github.com/phantomptr/ps5upload/releases')).toBe('https://github.com/phantomptr/ps5upload')
  expect(repoUrl('https://example.com/x')).toBe('https://example.com/x')
})

it('finds the release a download comes from, tags with a slash included', () => {
  expect(releaseOf('https://github.com/Dang3rZone/Haul/releases/download/v2.1.0/haul.elf')).toEqual({
    api: 'https://api.github.com/repos/Dang3rZone/Haul/releases/tags/v2.1.0',
    page: 'https://github.com/Dang3rZone/Haul/releases/tag/v2.1.0',
  })
  expect(releaseOf('https://github.com/o/r/releases/download/ps5/v1/r.elf')?.page).toBe('https://github.com/o/r/releases/tag/ps5/v1')
  expect(releaseOf('https://example.com/haul.elf')).toBeUndefined()
})
