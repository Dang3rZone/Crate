import { expect, it } from 'vitest'
import { dropReplaced } from './replaced.ts'
import type { Entry } from './types.ts'

const run = (...ids: string[]) => {
  const { payloads, dropped } = dropReplaced(ids.map((id) => ({ id }) as Entry), [{ id: 'old', by: 'next', why: 'Same author.' }])
  return { ids: payloads.map((p) => p.id), dropped }
}

it('drops a replaced payload with its reason, unless its replacement is missing', () => {
  expect(run('old', 'next')).toEqual({ ids: ['next'], dropped: ['old: replaced by next. Same author.'] })
  expect(run('old')).toEqual({ ids: ['old'], dropped: [] })
})

it('drops a pre-release only when its stable version is listed', () => {
  expect(run('loader', 'loader-pre-release', 'app', 'app-beta', 'only-beta')).toEqual({
    ids: ['loader', 'app', 'only-beta'],
    dropped: ['loader-pre-release: pre-release of loader', 'app-beta: pre-release of app'],
  })
})
