import { expect, it, vi } from 'vitest'
import { DEFAULT_QUERY, type Entry, readQuery, repoUrl, select, writeQuery } from './catalog.ts'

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

it('splits the last 30 days into New and Updated, newest first, with no payload in both', () => {
  vi.useFakeTimers({ now: new Date('2026-12-31T12:00:00Z') })
  const dated = (id: string, first_seen: string, last_update: string, list = 'curated') =>
    entry(id, { last_update, crate: { list, stars: 100, last_commit: '2026-12-01', first_seen } })
  const payloads = [
    dated('new-edge', '2026-12-01', '2026-12-01'),
    dated('new-today', '2026-12-31', '2026-06-01', 'love'),
    dated('updated-edge', '2026-11-30', '2026-12-01'),
    dated('updated-today', '2026-10-30', '2026-12-31', 'love'),
    dated('quiet', '2026-11-30', '2026-11-30'),
  ]
  const ids = (list: string) => select(payloads, { ...DEFAULT_QUERY, list }).map((p) => p.id)
  expect(ids('new')).toEqual(['new-today', 'new-edge'])
  expect(ids('updated')).toEqual(['updated-today', 'updated-edge'])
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
