import { afterEach, expect, it, vi } from 'vitest'
import { fetchStars } from './github.ts'

afterEach(() => vi.unstubAllGlobals())

it('batches repos into one query and maps missing repos to 0', async () => {
  const fetch = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ data: { r0: { stargazerCount: 122 }, r1: null } })),
  )
  vi.stubGlobal('fetch', fetch)
  const stars = await fetchStars(['dang3rzone/haul', 'gone/repo'], 'token')
  expect(fetch).toHaveBeenCalledOnce()
  expect([...stars]).toEqual([['dang3rzone/haul', 122], ['gone/repo', 0]])
})

it('throws when GitHub refuses the query', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
  await expect(fetchStars(['a/b'], 'bad')).rejects.toThrow('401')
})
