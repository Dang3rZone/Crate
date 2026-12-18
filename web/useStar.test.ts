// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

// GitHub's starred list for the signed-in visitor, and every call the store made.
let stars: Set<string>
let calls: string[]
let expired: boolean
beforeEach(() => {
  stars = new Set()
  calls = []
  expired = false
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    calls.push(`${method} ${url}`)
    if (url.endsWith('/github/token')) return Response.json({ token: 'ghu_new' })
    if (expired) return new Response(null, { status: 401 })
    const repo = url.replace('https://api.github.com/user/starred/', '')
    if (method === 'PUT') stars.add(repo)
    return new Response(null, { status: stars.has(repo) ? 204 : 404 })
  })
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.resetModules()
})

// The module reads GitHub's answer when it loads, like the store does on opening.
const load = async () => {
  const mod = await import('./useStar.ts')
  const go = vi.spyOn(mod.nav, 'go').mockImplementation(() => {})
  return { ...mod, go }
}
const wait = () => act(() => new Promise((done) => setTimeout(done, 0)))

it('reads the repo of a GitHub source only', async () => {
  const { repoOf } = await load()
  expect(repoOf('https://github.com/o/haul/releases')).toBe('o/haul')
  expect(repoOf('https://gitlab.com/o/haul')).toBeUndefined()
})

it('stars in one press once signed in, and shows stars given before', async () => {
  localStorage.setItem('crate-github', 'ghu_old')
  stars.add('o/kept')
  const { useStar } = await load()
  const kept = renderHook(() => useStar('o/kept'))
  const haul = renderHook(() => useStar('o/haul'))
  await wait()
  expect(kept.result.current.status).toBe('starred')
  expect(haul.result.current.status).toBe('idle')

  await act(() => haul.result.current.star())
  expect(haul.result.current.status).toBe('starred')
  expect(stars.has('o/haul')).toBe(true)
})

it('sends a visitor who is not signed in to GitHub through the Worker', async () => {
  history.replaceState(null, '', '/?open=haul')
  const { useStar, go } = await load()
  const { result } = renderHook(() => useStar('o/haul'))
  await act(() => result.current.star())
  const to = new URL(go.mock.calls[0][0])
  expect(to.origin + to.pathname).toBe('https://crate.dang3rzone.workers.dev/github/login')
  expect(to.searchParams.get('back')).toBe(`${location.origin}/`)
  expect(to.searchParams.get('challenge')).toMatch(/^[\w-]{43}$/)
  const trip = JSON.parse(sessionStorage.getItem('crate-github-trip')!)
  expect(trip).toMatchObject({ state: to.searchParams.get('state'), search: '?open=haul', repo: 'o/haul' })
})

it('signs in again when the token has expired', async () => {
  localStorage.setItem('crate-github', 'ghu_old')
  expired = true
  const { useStar, go } = await load()
  const { result } = renderHook(() => useStar('o/haul'))
  await wait()
  await act(() => result.current.star())
  expect(localStorage.getItem('crate-github')).toBeNull()
  expect(go).toHaveBeenCalledOnce()
})

it('back from GitHub, puts the page back and stars the repo', async () => {
  sessionStorage.setItem('crate-github-trip', JSON.stringify({ state: 's1', verifier: 'v1', search: '?open=haul', repo: 'o/haul' }))
  history.replaceState(null, '', '/?code=c1&state=s1')
  const { useStar } = await load()
  expect(location.search).toBe('?open=haul')
  const { result } = renderHook(() => useStar('o/haul'))
  await wait()
  await wait()
  expect(result.current.status).toBe('starred')
  expect(localStorage.getItem('crate-github')).toBe('ghu_new')
  expect(calls).toContain('PUT https://api.github.com/user/starred/o/haul')
})

it('ignores an answer it did not ask for', async () => {
  sessionStorage.setItem('crate-github-trip', JSON.stringify({ state: 's1', verifier: 'v1', search: '', repo: 'o/haul' }))
  history.replaceState(null, '', '/?code=c1&state=forged')
  await load()
  expect(location.search).toBe('')
  expect(calls).toEqual([])
  expect(localStorage.getItem('crate-github')).toBeNull()
})
