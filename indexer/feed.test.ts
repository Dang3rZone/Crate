// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { feed } from './feed.ts'
import type { Entry } from './types.ts'

const SITE = 'https://example.com/Crate/'
const entry = (id: string, first_seen: string, last_update: string, p: Partial<Entry> = {}) =>
  ({ id, name: id, version: 'v1', description: '', last_update, crate: { list: 'curated', stars: 100, last_commit: '2026-12-01', first_seen }, ...p }) as Entry

function entries(kept: Entry[]) {
  const doc = new DOMParser().parseFromString(feed(kept, SITE), 'application/xml')
  expect(doc.querySelector('parsererror')).toBeNull()
  const text = (e: Element, tag: string) => e.querySelector(tag)?.textContent
  return [...doc.querySelectorAll('entry')].map((e) => ({
    id: text(e, 'id'),
    title: text(e, 'title'),
    updated: text(e, 'updated'),
    link: e.querySelector('link')?.getAttribute('href'),
    summary: text(e, 'summary'),
  }))
}

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-31T12:00:00Z') }))
afterEach(() => void vi.useRealTimers())

it('lists the last 30 days newest first, telling new payloads from updates', () => {
  const titles = entries([
    entry('added', '2026-12-20', '2026-06-01'),
    entry('updated', '2026-12-05', '2026-12-30'),
    entry('quiet', '2026-10-30', '2026-11-30'),
  ]).map((e) => [e.title, e.updated])
  expect(titles).toEqual([['updated v1', '2026-12-30T00:00:00Z'], ['New: added v1', '2026-12-20T00:00:00Z']])
})

it('gives each version its own id and links to the payload page', () => {
  const at = (version: string, last_update: string) => entries([entry('haul', '2026-12-06', last_update, { version })])[0]
  expect(at('v2', '2026-12-20').id).toBe(at('v2', '2026-12-21').id)
  expect(at('v2', '2026-12-20').id).not.toBe(at('v3', '2026-12-20').id)
  expect(at('v2', '2026-12-20').link).toBe(`${SITE}p/haul/`)
})

it('stays valid XML whatever a name or description holds', () => {
  const [e] = entries([entry('odd', '2026-12-20', '2026-12-20', { name: 'A & <b>', description: 'Say "hi"\u0008 & <script>' })])
  expect(e.title).toBe('New: A & <b> v1')
  expect(e.summary).toBe('Say "hi" & <script>')
})
