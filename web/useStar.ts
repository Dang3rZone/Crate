import { useEffect, useState } from 'react'
import { API } from './useMyList.ts'

const TOKEN = 'crate-github'
const TRIP = 'crate-github-trip'

/** Where sign-in leaves the store. A test swaps it. */
export const nav = { go: (url: string) => location.assign(url) }

/** owner/name of a GitHub source, or nothing for one elsewhere. */
export const repoOf = (source: string) => /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)/i.exec(source)?.[1]

// Storage throws where the browser blocks it. Starring then signs in every time.
const read = (store: Storage, key: string) => {
  try {
    return store.getItem(key)
  } catch {
    return null
  }
}
const keep = (store: Storage, key: string, value?: string) => {
  try {
    value ? store.setItem(key, value) : store.removeItem(key)
  } catch {}
}

const base64url = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Sends the visitor to GitHub to allow starring, then back to the page they were on to star the repo. */
async function signIn(repo: string) {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)))
  const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
  const state = crypto.randomUUID()
  keep(sessionStorage, TRIP, JSON.stringify({ state, verifier, search: location.search, repo }))
  nav.go(`${API}github/login?${new URLSearchParams({ state, challenge, back: location.origin + location.pathname })}`)
}

/**
 * GitHub comes back with ?code=&state= (or ?error=). This puts back the page the visitor was on before the store
 * reads its URL, and trades the code for a token once. It runs when the module loads, so it happens only once.
 */
export function land(): { repo: string; token: Promise<string | undefined> } | undefined {
  const params = new URLSearchParams(location.search)
  if (!params.has('state') || !(params.has('code') || params.has('error'))) return
  const trip = JSON.parse(read(sessionStorage, TRIP) ?? 'null') as { state: string; verifier: string; search: string; repo: string } | null
  keep(sessionStorage, TRIP)
  history.replaceState(null, '', location.pathname + (trip?.search ?? ''))
  const code = params.get('code')
  if (!trip || !code || trip.state !== params.get('state')) return
  const token = fetch(`${API}github/token`, { method: 'POST', body: JSON.stringify({ code, verifier: trip.verifier }) })
    .then((res) => (res.ok ? (res.json() as Promise<{ token: string }>) : undefined))
    .then((answer) => {
      keep(localStorage, TOKEN, answer?.token)
      return answer?.token
    })
    .catch(() => undefined)
  return { repo: trip.repo, token }
}
let landed = land()

const github = (repo: string, method: 'GET' | 'PUT', token: string) =>
  fetch(`https://api.github.com/user/starred/${repo}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } })

export type StarStatus = 'idle' | 'busy' | 'starred' | 'failed'

/** Stars a repo for the visitor in one press. The token can only star, and lives in this browser. */
export function useStar(repo?: string) {
  const [status, setStatus] = useState<StarStatus>('idle')

  // Finishes a star that sent the visitor to GitHub, or shows a star they already gave.
  useEffect(() => {
    if (!repo) return
    let live = true
    const set = (s: StarStatus) => live && setStatus(s)
    async function start(trip = landed?.repo === repo ? landed : undefined) {
      if (trip) {
        set('busy')
        const token = await trip.token
        landed = undefined
        if (!token) return set('failed')
        return set((await github(repo!, 'PUT', token)).ok ? 'starred' : 'failed')
      }
      const token = read(localStorage, TOKEN)
      if (!token) return
      const res = await github(repo!, 'GET', token)
      if (res.status === 401) keep(localStorage, TOKEN)
      if (res.status === 204) set('starred')
    }
    start().catch(() => set('idle'))
    return () => {
      live = false
    }
  }, [repo])

  async function star() {
    if (!repo) return
    const token = read(localStorage, TOKEN)
    if (!token) return signIn(repo)
    setStatus('busy')
    try {
      const res = await github(repo, 'PUT', token)
      // Tokens last 8 hours. GitHub remembers the visitor said yes, so signing in again is quick.
      if (res.status === 401) {
        keep(localStorage, TOKEN)
        return signIn(repo)
      }
      setStatus(res.ok ? 'starred' : 'failed')
    } catch {
      setStatus('failed')
    }
  }

  return { status, star }
}
