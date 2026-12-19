import { useEffect, useState } from 'react'
import { API } from './useMyList.ts'

const KEY = 'crate-stars'

// Storage throws where the browser blocks it. Stars then last until the page closes.
function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

/**
 * Crate stars. This browser remembers which payloads the visitor starred, and the Worker only keeps a count per
 * payload. No cookies and nothing about the visitor leaves the browser.
 */
export function useStars() {
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [mine, setMine] = useState(read)

  useEffect(() => {
    fetch(`${API}stars`)
      .then((res) => (res.ok ? res.json() : {}))
      .then(setCounts, () => {})
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(mine))
    } catch {}
  }, [mine])

  // Shows the change at once and puts it back if the Worker says no.
  async function toggle(id: string) {
    const on = !mine.includes(id)
    const flip = (star: boolean) => {
      setMine((m) => (star ? [...m.filter((i) => i !== id), id] : m.filter((i) => i !== id)))
      setCounts((c) => ({ ...c, [id]: Math.max((c[id] ?? 0) + (star ? 1 : -1), 0) }))
    }
    flip(on)
    try {
      const res = await fetch(`${API}stars/${encodeURIComponent(id)}`, { method: on ? 'PUT' : 'DELETE' })
      if (!res.ok) throw new Error(`stars: ${res.status}`)
      const { n } = (await res.json()) as { n: number }
      setCounts((c) => ({ ...c, [id]: n }))
    } catch {
      flip(!on)
    }
  }

  return { counts, starred: (id: string) => mine.includes(id), toggle }
}

export interface StarProps {
  count: number
  on: boolean
  onToggle: () => void
}
