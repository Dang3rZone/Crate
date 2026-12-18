import { source } from '../indexer/source.ts'
import type { Entry } from '../indexer/types.ts'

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
    get(code: string, type: 'json'): Promise<Saved | null>
    put(code: string, value: string): Promise<void>
  }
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

/** POST / creates a list, PUT /<code>.json saves it, GET /<code>.json is the Payload Manager source. */
async function handle(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url)

  async function save(code: string, key: string, answer: object): Promise<Response> {
    const body = (await request.json().catch(() => null)) as { ids?: unknown } | null
    if (!Array.isArray(body?.ids)) return fail(400, 'Send the payloads as { "ids": [] }')
    const ids = (await pick(body.ids)).map((p) => p.id)
    await env.LISTS.put(code, JSON.stringify({ ids, key } satisfies Saved))
    return Response.json({ ...answer, ids })
  }

  if (request.method === 'POST' && pathname === '/') {
    const code = crypto.randomUUID().slice(-12)
    const token = crypto.randomUUID()
    return save(code, await hash(token), { code, token })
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
      res.headers.set('Access-Control-Allow-Methods', 'PUT')
      res.headers.set('Access-Control-Allow-Headers', 'Authorization')
    }
    return res
  },
}
