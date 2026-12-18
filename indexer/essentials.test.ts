import { expect, it } from 'vitest'
import { markEssentials } from './essentials.ts'
import type { Entry } from './types.ts'

const entry = (id: string): Entry => ({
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
})

it('marks the picks with their reason and names the ones missing from the catalog', () => {
  const { payloads, missing } = markEssentials([entry('haul'), entry('other')], [
    { id: 'haul', why: 'Made by Dang3rZone.' },
    { id: 'gone', why: 'Not listed anymore.' },
  ])
  expect(payloads.map((p) => [p.id, p.crate.essential])).toEqual([['haul', 'Made by Dang3rZone.'], ['other', undefined]])
  expect(missing).toEqual(['gone'])
})
