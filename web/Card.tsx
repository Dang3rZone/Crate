import type { CSSProperties } from 'react'
import { type Entry, LISTS, initials } from './catalog.ts'

// Muted tape colours. A category always gets the same one, so a colour means something across the store.
const TAPES = ['#3f6e8c', '#a8574a', '#5d7a4f', '#8a6d2f', '#6c5a86', '#3f7d78']

export function tapeColor(category: string): string {
  let sum = 0
  for (const c of category) sum += c.charCodeAt(0)
  return TAPES[sum % TAPES.length]
}

export function Card({ payload, icon }: { payload: Entry; icon?: string }) {
  const list = LISTS.find((l) => l.id === payload.crate.list)
  return (
    <div className="parcel">
      <p className="slip" aria-hidden="true">
        File: {payload.filename}
      </p>
      <article className="card">
        <span className="tape" style={{ '--tape': tapeColor(payload.category) } as CSSProperties}>
          {payload.category}
        </span>
        <span className={`stamp stamp-${payload.crate.list}`}>{list?.label}</span>
        <div className="head">
          {icon ? (
            <img className="icon" src={icon} alt="" />
          ) : (
            <span className="icon initials" aria-hidden="true">
              {initials(payload.name)}
            </span>
          )}
          <div className="title">
            <h2>{payload.name}</h2>
            <p className="by">{[payload.author, payload.version].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <p className="description">{payload.description}</p>
        <p className="meta">
          <span aria-label={`${payload.crate.stars} stars`}>★ {payload.crate.stars}</span>
          <span>Updated {payload.last_update}</span>
        </p>
      </article>
    </div>
  )
}
