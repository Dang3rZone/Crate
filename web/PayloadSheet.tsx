import { useEffect, useRef } from 'react'
import { Icon, tapeColor } from './Card.tsx'
import { type Entry, LISTS, repoUrl } from './catalog.ts'
import type { CSSProperties } from 'react'

const LIST_NOTES: Record<string, string> = {
  curated: 'In Crate because its GitHub repo has 50 stars or more.',
  love: 'In Needs love: under 50 stars and still being worked on. A star helps.',
}

export function PayloadSheet({ payload, icon, onClose }: { payload: Entry; icon?: string; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    closeButton.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current()
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('keydown', onKey)
      before?.focus()
    }
  }, [])

  const rows: [string, string | undefined][] = [
    ['Version', payload.version],
    ['Author', payload.author],
    ['Stars', String(payload.crate.stars)],
    ['Updated', payload.last_update],
    ['Last commit', payload.crate.last_commit],
    ['File', payload.filename],
  ]

  return (
    <div className="backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-name">
        <span className="tape" style={{ '--tape': tapeColor(payload.category) } as CSSProperties}>
          {payload.category}
        </span>
        <button ref={closeButton} className="close" aria-label="Close" onClick={onClose}>
          ✕
        </button>
        <div className="head">
          <Icon name={payload.name} src={icon} />
          <div className="title">
            <h2 id="sheet-name">{payload.name}</h2>
            <p className={`stamp-inline stamp-${payload.crate.list}`}>{LISTS.find((l) => l.id === payload.crate.list)?.label}</p>
          </div>
        </div>
        <p>{payload.description}</p>
        <dl>
          {rows
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <p className="note">{LIST_NOTES[payload.crate.list]}</p>
        <a className="button" href={repoUrl(payload.source)} target="_blank" rel="noopener noreferrer">
          ★ Star on GitHub
        </a>
      </div>
    </div>
  )
}
