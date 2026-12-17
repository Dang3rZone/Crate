import { afterEach, expect, it, vi } from 'vitest'
import { fetchRepos } from './github.ts'

afterEach(() => vi.unstubAllGlobals())

it('batches repos into one query and leaves out repos GitHub did not find', async () => {
  const found = { stargazerCount: 122, defaultBranchRef: { target: { committedDate: '2026-12-17T10:00:00Z' } } }
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: { r0: found, r1: null } })))
  vi.stubGlobal('fetch', fetch)
  const repos = await fetchRepos(['dang3rzone/haul', 'gone/repo'], 'token')
  expect(fetch).toHaveBeenCalledOnce()
  expect([...repos]).toEqual([['dang3rzone/haul', { stars: 122, lastCommit: '2026-12-17T10:00:00Z' }]])
})

it('throws when GitHub refuses the query', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
  await expect(fetchRepos(['a/b'], 'bad')).rejects.toThrow('401')
})

it('asks GitHub in batches of 50 repos', async () => {
  const fetch = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ data: {} })))
  vi.stubGlobal('fetch', fetch)
  await fetchRepos(Array.from({ length: 120 }, (_, i) => `o/r${i}`), 'token')
  expect(fetch).toHaveBeenCalledTimes(3)
})
