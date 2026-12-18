import { expect, it } from 'vitest'
import { markSeen } from './seen.ts'
import type { Entry } from './types.ts'

const entry = (id: string) => ({ id, crate: { list: 'curated', stars: 100, last_commit: '2026-12-01' } }) as Entry

it('dates new payloads today, keeps known dates and remembers payloads that drop out', () => {
  const first = markSeen([entry('haul'), entry('new')], { haul: '2026-12-06' }, '2026-12-18')
  expect(first.payloads.map((p) => [p.id, p.crate.first_seen])).toEqual([['haul', '2026-12-06'], ['new', '2026-12-18']])

  const gone = markSeen([entry('haul')], first.seen, '2026-12-19')
  const back = markSeen([entry('new')], gone.seen, '2026-12-20')
  expect(back.payloads[0].crate.first_seen).toBe('2026-12-18')
})
