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
  /** The GitHub app that may only star repos. Both are Worker secrets. */
  GITHUB_CLIENT_ID: string
  GITHUB_CLIENT_SECRET: string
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
 * Star from the store. GET /github/login sends the visitor to GitHub, which sends them back to the store with a code.
 * POST /github/token trades that code for a token the store keeps. The secret never leaves the Worker, and nothing is stored here.
 */
async function github(request: Request, env: Env, url: URL): Promise<Response> {
  if (request.method === 'GET' && url.pathname === '/github/login') {
    const { state = '', challenge = '', back = '' } = Object.fromEntries(url.searchParams)
    if (!ORIGINS.some((o) => back.startsWith(`${o}/`))) return fail(400, 'Sign in from the store')
    const to = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, redirect_uri: back, state, code_challenge: challenge, code_challenge_method: 'S256' })
    return new Response(null, { status: 302, headers: { Location: `https://github.com/login/oauth/authorize?${to}` } })
  }
  if (request.method === 'POST' && url.pathname === '/github/token') {
    const body = (await request.json().catch(() => null)) as { code?: unknown; verifier?: unknown } | null
    if (typeof body?.code !== 'string' || typeof body.verifier !== 'string') return fail(400, 'Send { "code": "", "verifier": "" }')
    const res = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code: body.code, code_verifier: body.verifier }),
    })
    const answer = (await res.json().catch(() => ({}))) as { access_token?: string }
    return answer.access_token ? Response.json({ token: answer.access_token }) : fail(400, 'GitHub refused the sign-in')
  }
  return fail(404, 'No such page')
}

/** POST / creates a list, PUT /<code>.json saves it, GET /<code>.json is the Payload Manager source. */
async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  const { pathname } = url
  if (pathname.startsWith('/github/')) return github(request, env, url)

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
      res.headers.set('Access-Control-Allow-Methods', 'PUT')
      res.headers.set('Access-Control-Allow-Headers', 'Authorization')
    }
    return res
  },
}
