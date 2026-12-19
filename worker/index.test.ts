import { beforeEach, expect, it, vi } from 'vitest'
import worker, { type Env } from './index.ts'
import { MAX_IDS, MAX_NEW } from './limits.ts'

const entry = (id: string) => ({ id, url: `https://github.com/x/${id}`, crate: { list: 'curated', stars: 100, last_commit: '2026-12-01' } })
const catalog = (...ids: string[]) => vi.stubGlobal('fetch', async () => Response.json({ payloads: ids.map(entry) }))

// Stands in for D1 and the rate limiter, answering the Worker's few queries from a map.
let counts: Map<string, number>
let allowed: number
const STARS: Env['STARS'] = {
  prepare(sql: string) {
    let id = ''
    const statement = {
      bind: (value: unknown) => ((id = String(value)), statement),
      all: async <T,>() => ({ results: [...counts].filter(([, n]) => n > 0).map(([id, n]) => ({ id, n })) as T[] }),
      first: async <T,>() => {
        if (sql.startsWith('INSERT')) counts.set(id, (counts.get(id) ?? 0) + 1)
        else if (!counts.has(id)) return null
        else counts.set(id, Math.max(counts.get(id)! - 1, 0))
        return { n: counts.get(id) } as T
      },
    }
    return statement
  },
}

let env: Env
beforeEach(() => {
  const kv = new Map<string, string>()
  counts = new Map()
  allowed = Infinity
  env = { STARS, STAR_LIMIT: { limit: async () => ({ success: allowed-- > 0 }) }, LISTS: { get: async (code) => JSON.parse(kv.get(code) ?? 'null'), put: async (code, value) => void kv.set(code, value) } }
  catalog('haul', 'nanodns')
})

const send = (method: string, path: string, body?: object, token?: string, ip = '203.0.113.1') =>
  worker.fetch(
    new Request(`https://crate.test/${path}`, {
      method,
      body: body && JSON.stringify(body),
      headers: { 'CF-Connecting-IP': ip, ...(token && { Authorization: `Bearer ${token}` }) },
    }),
    env,
  )
const create = async (...ids: string[]) => (await send('POST', '', { ids })).json()
const served = async (code: string) => (await (await send('GET', `${code}.json`)).json()).payloads.map((p: { id: string }) => p.id)

it("serves a list as a source with the catalog's payloads and icons", async () => {
  const { code } = await create('haul')
  expect(await (await send('GET', `${code}.json`)).json()).toEqual({
    name: 'Crate: my list',
    icons_url: 'https://dang3rzone.github.io/Crate/icons.json',
    payloads: [{ id: 'haul', url: 'https://github.com/x/haul' }],
  })
})

it('only keeps ids from the catalog', async () => {
  const { ids } = await create('haul', 'haul', 'evil')
  expect(ids).toEqual(['haul'])
})

it('saves with the edit token and refuses any other', async () => {
  const { code, token } = await create('haul')
  expect((await send('PUT', `${code}.json`, { ids: [] })).status).toBe(403)
  expect((await send('PUT', `${code}.json`, { ids: [] }, 'wrong')).status).toBe(403)
  expect(await served(code)).toEqual(['haul'])

  expect((await send('PUT', `${code}.json`, { ids: ['nanodns'] }, token)).status).toBe(200)
  expect(await served(code)).toEqual(['nanodns'])
})

it('leaves out a payload while the catalog does', async () => {
  const { code } = await create('haul', 'nanodns')
  catalog('haul')
  expect(await served(code)).toEqual(['haul'])
  catalog('haul', 'nanodns')
  expect(await served(code)).toEqual(['haul', 'nanodns'])
})

it('never answers with an empty list when the catalog fails', async () => {
  const { code } = await create('haul')
  vi.stubGlobal('fetch', async () => new Response('', { status: 503 }))
  await expect(send('GET', `${code}.json`)).rejects.toThrow('503')
})

it('refuses unknown lists and bodies without ids', async () => {
  expect((await send('GET', '000000000000.json')).status).toBe(404)
  expect((await send('POST', '', { ids: 'haul' })).status).toBe(400)
})

it('refuses a list bigger than the limit', async () => {
  const ids = Array.from({ length: MAX_IDS + 1 }, () => 'haul')
  expect((await send('POST', '', { ids })).status).toBe(413)
  const { code, token } = await create('haul')
  expect((await send('PUT', `${code}.json`, { ids }, token)).status).toBe(413)
  expect((await send('PUT', `${code}.json`, { ids: ids.slice(1) }, token)).status).toBe(200)
})

it('limits new lists per address and day, but not edits', async () => {
  const { code, token } = await create('haul')
  for (let i = 1; i < MAX_NEW; i++) await create('haul')
  expect((await send('POST', '', { ids: [] })).status).toBe(429)
  expect((await send('POST', '', { ids: [] }, undefined, '203.0.113.2')).status).toBe(200)
  expect((await send('PUT', `${code}.json`, { ids: ['nanodns'] }, token)).status).toBe(200)

  vi.useFakeTimers({ now: Date.now() + 86_400_000, toFake: ['Date'] })
  expect((await send('POST', '', { ids: [] })).status).toBe(200)
  vi.useRealTimers()
})

it('counts Crate stars per payload and gives them back', async () => {
  expect((await send('PUT', 'stars/haul')).status).toBe(200)
  await send('PUT', 'stars/haul')
  expect(await (await send('PUT', 'stars/nanodns')).json()).toEqual({ id: 'nanodns', n: 1 })
  expect(await (await send('DELETE', 'stars/haul')).json()).toEqual({ id: 'haul', n: 1 })
  const all = await send('GET', 'stars')
  expect(all.headers.get('Cache-Control')).toBe('no-store')
  expect(await all.json()).toEqual({ haul: 1, nanodns: 1 })
  await send('DELETE', 'stars/nanodns')
  expect(await (await send('DELETE', 'stars/nanodns')).json()).toEqual({ id: 'nanodns', n: 0 })
  expect(await (await send('GET', 'stars')).json()).toEqual({ haul: 1 })
})

it('only stars payloads in the catalog, and slows down fast presses', async () => {
  expect((await send('PUT', 'stars/evil')).status).toBe(404)
  expect((await send('POST', 'stars/haul')).status).toBe(404)
  allowed = 1
  expect((await send('PUT', 'stars/haul')).status).toBe(200)
  expect((await send('PUT', 'stars/haul')).status).toBe(429)
  expect(counts.get('haul')).toBe(1)
})

it('takes edits from the store and refuses other sites', async () => {
  const from = (origin: string, method: string) => worker.fetch(new Request('https://crate.test/', { method, headers: { Origin: origin } }), env)
  const preflight = await from('https://dang3rzone.github.io', 'OPTIONS')
  expect(preflight.status).toBe(204)
  expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://dang3rzone.github.io')
  expect((await from('https://evil.example', 'POST')).status).toBe(403)
})
