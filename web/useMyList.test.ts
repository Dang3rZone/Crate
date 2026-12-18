// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SAVE_DELAY, useMyList } from './useMyList.ts'

const CODE = '0123456789ab'
const TOKEN = '11111111-2222-3333-4444-555555555555'
const keep = (list: object) => localStorage.setItem('crate-list', JSON.stringify(list))
const kept = () => JSON.parse(localStorage.getItem('crate-list')!)

// Answers like the Worker, and keeps what was sent.
let down: boolean | number
let sent: { method: string; path: string; ids: string[] }[]
beforeEach(() => {
  vi.useFakeTimers()
  down = false
  sent = []
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (down) return new Response('', { status: down === true ? 500 : down })
    if (!init) return Response.json({ payloads: [{ id: 'remote' }] })
    sent.push({ method: init.method!, path: new URL(url).pathname, ids: JSON.parse(init.body as string).ids })
    return Response.json(init.method === 'POST' ? { code: CODE, token: TOKEN } : {})
  })
})
afterEach(() => {
  cleanup()
  localStorage.clear()
  history.replaceState(null, '', '/')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const wait = (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms))
const open = async () => {
  const { result } = renderHook(() => useMyList())
  await wait()
  return result
}

it('sends several clicks as one save, then edits the same list', async () => {
  const list = await open()
  act(() => list.current.toggle('a'))
  act(() => list.current.toggle('b'))
  expect(list.current.url).toBeUndefined()
  await wait(SAVE_DELAY)
  expect(list.current.url).toBe(`https://crate.dang3rzone.workers.dev/${CODE}.json`)
  expect(list.current.pending).toBe(false)

  act(() => list.current.toggle('a'))
  await wait(SAVE_DELAY)
  expect(sent).toEqual([
    { method: 'POST', path: '/', ids: ['a', 'b'] },
    { method: 'PUT', path: `/${CODE}.json`, ids: ['b'] },
  ])
})

it('never creates a second list while the first save is slow', async () => {
  const answer = fetch
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    await new Promise((done) => setTimeout(done, SAVE_DELAY * 3))
    return answer(url, init)
  })
  const list = await open()
  act(() => list.current.toggle('a'))
  await wait(SAVE_DELAY)
  act(() => list.current.toggle('b'))
  await wait(SAVE_DELAY * 3)
  await wait(SAVE_DELAY * 4)
  expect(sent.map((s) => [s.method, s.ids])).toEqual([['POST', ['a']], ['PUT', ['a', 'b']]])
})

it('says when a save fails, keeps the change and saves it on retry', async () => {
  down = true
  const list = await open()
  act(() => list.current.toggle('a'))
  await wait(SAVE_DELAY)
  expect(list.current.error).toBe('save')
  expect(kept()).toMatchObject({ ids: ['a'], pending: true })

  down = false
  await act(() => list.current.retry())
  expect(list.current.error).toBeUndefined()
  expect(kept()).toMatchObject({ code: CODE, pending: false })
})

it("says when the Worker's limits refuse a save", async () => {
  down = 429
  const list = await open()
  act(() => list.current.toggle('a'))
  await wait(SAVE_DELAY)
  expect(list.current.error).toBe('many')
  expect(kept()).toMatchObject({ ids: ['a'], pending: true })

  down = 413
  await act(() => list.current.retry())
  expect(list.current.error).toBe('full')
})

it('picks up changes from another device, but not right after a save here', async () => {
  keep({ code: CODE, token: TOKEN, ids: ['a'], changed: Date.now() - 10_000 })
  expect((await open()).current.ids).toEqual(['a'])
  cleanup()
  keep({ code: CODE, token: TOKEN, ids: ['a'], changed: Date.now() - 600_000 })
  expect((await open()).current.ids).toEqual(['remote'])
})

it('opens an edit link, and takes the token out of the address', async () => {
  location.hash = `edit=${CODE}.${TOKEN}`
  const list = await open()
  expect(list.current.ids).toEqual(['remote'])
  expect(list.current.editUrl).toBe(`${location.origin}/#edit=${CODE}.${TOKEN}`)
  expect(location.hash).toBe('')
})

it('asks before an edit link replaces a list, and keeps it when the link fails', async () => {
  const mine = { code: 'aaaaaaaaaaaa', token: TOKEN, ids: ['a'], changed: Date.now() }
  keep(mine)
  const confirm = vi.fn(() => false)
  vi.stubGlobal('confirm', confirm)
  location.hash = `edit=${CODE}.${TOKEN}`
  expect((await open()).current.ids).toEqual(['a'])
  expect(confirm).toHaveBeenCalledOnce()
  cleanup()

  confirm.mockReturnValue(true)
  down = true
  location.hash = `edit=${CODE}.${TOKEN}`
  const list = await open()
  expect(list.current.error).toBe('open')
  expect(kept()).toMatchObject(mine)
})
