import { source } from '../indexer/source.ts'
import type { Entry } from '../indexer/types.ts'
import { MAX_IDS, MAX_NEW } from './limits.ts'

const SITE = 'https://dang3rzone.github.io/Crate/'
// The store and its dev server. Requests from outside a web page carry no origin.
const ORIGINS = [new URL(SITE).origin, 'http://localhost:5173']

interface Saved {
  ids: string[]
  /** Hash of the edit token. The token itself only lives in the owner's browser. */
  key: string
}
export interface Env {
  LISTS: {
    get<T = Saved>(key: string, type: 'json'): Promise<T | null>
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
  }
  /** Crate stars: one row per payload with its count. */
  STARS: {
    prepare(sql: string): { bind(...values: unknown[]): Statement } & Statement
  }
  STAR_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> }
}
interface Statement {
  all<T>(): Promise<{ results: T[] }>
  first<T>(): Promise<T | null>
}

/** Payloads always come from the catalog, so a list can't add one of its own. A failed read throws, and Payload Manager keeps its last copy. */
async function pick(ids: string[]): Promise<Entry[]> {
  const res = await fetch(`${SITE}catalog.json`)
  if (!res.ok) throw new Error(`catalog.json: ${res.status}`)
  const { payloads } = (await res.json()) as { payloads: Entry[] }
  return payloads.filter((p) => ids.includes(p.id))
}

async function hash(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
}

const fail = (status: number, message: string) => new Response(message, { status })

/**
 * Crate stars. GET /stars is every count, PUT /stars/<id> stars a payload and DELETE /stars/<id> takes the star back.
 * Who starred what lives only in the visitor's browser. The Worker keeps a count per payload and nothing about anyone.
 */
async function stars(request: Request, env: Env, pathname: string): Promise<Response> {
  if (pathname === '/stars' && request.method === 'GET') {
    const { results } = await env.STARS.prepare('SELECT id, n FROM stars WHERE n > 0').all<{ id: string; n: number }>()
    // Never cached, or a reload right after a star would show the count from before it.
    return Response.json(Object.fromEntries(results.map((r) => [r.id, r.n])), { headers: { 'Cache-Control': 'no-store' } })
  }
  const id = pathname.match(/^\/stars\/([\w.-]+)$/)?.[1]
  if (!id || (request.method !== 'PUT' && request.method !== 'DELETE')) return fail(404, 'No such page')
  // The address only picks a counter Cloudflare keeps in memory for a minute.
  const { success } = await env.STAR_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') ?? '' })
  if (!success) return fail(429, 'Too many stars at once, try again in a minute')
  if (!(await pick([id])).length) return fail(404, 'No such payload')
  const row = await env.STARS.prepare(
    request.method === 'PUT'
      ? 'INSERT INTO stars (id, n) VALUES (?1, 1) ON CONFLICT (id) DO UPDATE SET n = n + 1 RETURNING n'
      : 'UPDATE stars SET n = max(n - 1, 0) WHERE id = ?1 RETURNING n',
  )
    .bind(id)
    .first<{ n: number }>()
  return Response.json({ id, n: row?.n ?? 0 })
}

/** POST / creates a list, PUT /<code>.json saves it, GET /<code>.json is the Payload Manager source. */
async function handle(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (pathname === '/stars' || pathname.startsWith('/stars/')) return stars(request, env, pathname)

  async function save(code: string, key: string, answer: object): Promise<Response> {
    const body = (await request.json().catch(() => null)) as { ids?: unknown } | null
    if (!Array.isArray(body?.ids)) return fail(400, 'Send the payloads as { "ids": [] }')
    if (body.ids.length > MAX_IDS) return fail(413, `A list holds up to ${MAX_IDS} payloads`)
    const ids = (await pick(body.ids)).map((p) => p.id)
    await env.LISTS.put(code, JSON.stringify({ ids, key } satisfies Saved))
    return Response.json({ ...answer, ids })
  }

  if (request.method === 'POST' && pathname === '/') {
    // Counted by a hash of the address and the day, gone after two days. KV can lag about a minute, so a fast burst may get a few more.
    const day = new Date().toISOString().slice(0, 10)
    const made = `made:${day}:${await hash(request.headers.get('CF-Connecting-IP') ?? '')}`
    const count = (await env.LISTS.get<number>(made, 'json')) || 0
    if (count >= MAX_NEW) return fail(429, 'Too many new lists from this address today')
    const code = crypto.randomUUID().slice(-12)
    const token = crypto.randomUUID()
    const res = await save(code, await hash(token), { code, token })
    if (res.ok) await env.LISTS.put(made, String(count + 1), { expirationTtl: 2 * 86400 })
    return res
  }

  const code = pathname.match(/^\/([0-9a-f]{12})\.json$/)?.[1]
  const list = code && (await env.LISTS.get(code, 'json'))
  if (!list) return fail(404, 'No such list')
  if (request.method === 'GET') return Response.json(source('Crate: my list', await pick(list.ids), `${SITE}icons.json`))
  if (request.method !== 'PUT') return fail(405, 'Use GET or PUT')

  const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
  if ((await hash(token)) !== list.key) return fail(403, 'Wrong edit token')
  return save(code, list.key, {})
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get('Origin')
    const known = origin && ORIGINS.includes(origin)
    if (origin && !known && request.method !== 'GET') return fail(403, 'Lists are edited in the store')
    const res = request.method === 'OPTIONS' ? new Response(null, { status: 204 }) : await handle(request, env)
    if (known) {
      res.headers.set('Access-Control-Allow-Origin', origin)
      res.headers.set('Access-Control-Allow-Methods', 'PUT, DELETE')
      res.headers.set('Access-Control-Allow-Headers', 'Authorization')
    }
    return res
  },
}
