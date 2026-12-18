import { beforeEach, expect, it, vi } from 'vitest'
import worker, { type Env } from './index.ts'

const entry = (id: string) => ({ id, url: `https://github.com/x/${id}`, crate: { list: 'curated', stars: 100, last_commit: '2026-12-01' } })
const catalog = (...ids: string[]) => vi.stubGlobal('fetch', async () => Response.json({ payloads: ids.map(entry) }))

let env: Env
beforeEach(() => {
  const kv = new Map<string, string>()
  env = { LISTS: { get: async (code) => JSON.parse(kv.get(code) ?? 'null'), put: async (code, value) => void kv.set(code, value) } }
  catalog('haul', 'nanodns')
})

const send = (method: string, path: string, body?: object, token?: string) =>
  worker.fetch(
    new Request(`https://crate.test/${path}`, {
      method,
      body: body && JSON.stringify(body),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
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

it('takes edits from the store and refuses other sites', async () => {
  const from = (origin: string, method: string) => worker.fetch(new Request('https://crate.test/', { method, headers: { Origin: origin } }), env)
  const preflight = await from('https://dang3rzone.github.io', 'OPTIONS')
  expect(preflight.status).toBe(204)
  expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://dang3rzone.github.io')
  expect((await from('https://evil.example', 'POST')).status).toBe(403)
})
