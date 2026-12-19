import { useEffect, useRef, useState } from 'react'
import { t } from './i18n.ts'

export const API = 'https://crate.dang3rzone.workers.dev/'
const KEY = 'crate-list'
/** Several clicks go out as one save. */
export const SAVE_DELAY = 2000
/** The Worker can serve the old list for about a minute after a save, so a fresh local one isn't replaced. */
const SETTLED = 120_000

interface Saved {
  code?: string
  token?: string
  ids: string[]
  changed: number
  /** Has changes the Worker doesn't have yet. */
  pending: boolean
}

const EMPTY: Saved = { ids: [], changed: 0, pending: false }

// Storage throws where the browser blocks it. The list then lasts until the page closes.
function read(): Saved {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return EMPTY
  }
}
function write(list: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {}
}

/** Why a save failed: the Worker's limits, or anything else (offline, a server error). */
export type SaveError = 'full' | 'many' | 'save'
const LIMITS: Record<number, SaveError> = { 413: 'full', 429: 'many' }

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API + path, init)
  if (!res.ok) throw new Error(`${path}: ${res.status}`, { cause: res.status })
  return res.json() as Promise<T>
}

/** The visitor's own list. This browser keeps a copy and the edit token, the Worker serves it to Payload Manager. */
export function useMyList() {
  const [list, setList] = useState(read)
  const [error, setError] = useState<SaveError | 'open'>()
  const busy = useRef(false)

  // Opens the list from an edit link, or picks up changes made on another device.
  useEffect(() => {
    async function open() {
      const mine = read()
      const [, code, token] = /^#edit=([0-9a-f]{12})\.([0-9a-f-]{36})$/.exec(location.hash) ?? []
      if (code) history.replaceState(null, '', location.pathname + location.search)
      const other = code && code !== mine.code ? { code, token } : undefined
      if (other) {
        if (mine.ids.length && !confirm(t('This link opens another list. Replace the one in this browser?'))) return
      } else if (!mine.code || mine.pending || Date.now() - mine.changed < SETTLED) return
      try {
        const { payloads } = await call<{ payloads: { id: string }[] }>(`${other?.code ?? mine.code}.json`)
        const ids = payloads.map((p) => p.id)
        setList((l) => (other ? { ...EMPTY, ...other, ids } : l.changed === mine.changed ? { ...l, ids } : l))
      } catch {
        if (other) setError('open')
      }
    }
    open()
    addEventListener('hashchange', open)
    return () => removeEventListener('hashchange', open)
  }, [])

  async function save() {
    // One at a time, so a slow first save can't create two lists. Newer changes follow once it's done.
    if (busy.current) return
    busy.current = true
    setError(undefined)
    const { code, token, ids } = list
    const body = JSON.stringify({ ids })
    try {
      const key = code
        ? await call(`${code}.json`, { method: 'PUT', body, headers: { Authorization: `Bearer ${token}` } }).then(() => ({ code, token }))
        : await call<{ code: string; token: string }>('', { method: 'POST', body })
      setList((l) => (l.code === code ? { ...l, code: key.code, token: key.token, pending: l.ids !== ids } : l))
    } catch (e) {
      setError(LIMITS[(e as Error).cause as number] ?? 'save')
    }
    busy.current = false
  }

  useEffect(() => {
    write(list)
    if (!list.pending) return
    const timer = setTimeout(save, SAVE_DELAY)
    return () => clearTimeout(timer)
  }, [list])

  const toggle = (id: string) =>
    setList((l) => ({ ...l, ids: l.ids.includes(id) ? l.ids.filter((i) => i !== id) : [...l.ids, id], changed: Date.now(), pending: true }))

  return {
    ids: list.ids,
    pending: list.pending,
    url: list.code && `${API}${list.code}.json`,
    // After the #, so the token never reaches a server's logs.
    editUrl: list.code && `${location.origin}${location.pathname}#edit=${list.code}.${list.token}`,
    error,
    toggle,
    retry: save,
  }
}
