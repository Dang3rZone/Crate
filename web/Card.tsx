import { type CSSProperties, useState } from 'react'
import { latest } from '../indexer/latest.ts'
import { type Entry, LISTS, initials } from './catalog.ts'
import { PickButton, type PickProps } from './PickButton.tsx'
import { StarToggle } from './StarToggle.tsx'
import type { StarProps } from './useStars.ts'
import { t } from './i18n.ts'

// Muted tape colours. A category always gets the same one, so a colour means something across the store.
// Each passes AA with paper text on it.
const TAPES = ['#3f6e8c', '#a8574a', '#58744b', '#8a6d2f', '#6c5a86', '#3c7772']

export function tapeColor(category: string): string {
  let sum = 0
  for (const c of category) sum += c.charCodeAt(0)
  return TAPES[sum % TAPES.length]
}

export function Icon({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false)
  return src && !failed ? (
    <img className="icon" src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className="icon initials" aria-hidden="true">
      {initials(name)}
    </span>
  )
}

interface CardProps extends PickProps {
  payload: Entry
  icon?: string
  href: string
  onOpen: () => void
  star: StarProps
}

export function Card({ payload, icon, href, onOpen, picked, onPick, star }: CardProps) {
  const list = LISTS.find((l) => l.id === payload.crate.list)
  const { date, isNew } = latest(payload)
  return (
    <div className="parcel">
      <p className="slip" aria-hidden="true">
        {t('File')}: {payload.filename}
      </p>
      <article className="card">
        <span className="tape" style={{ '--tape': tapeColor(payload.category) } as CSSProperties}>
          {payload.category}
        </span>
        <span className={`stamp stamp-${payload.crate.list}`}>{list && t(list.label)}</span>
        <div className="head">
          <Icon name={payload.name} src={icon} />
          <div className="title">
            <h2>
              <a
                href={href}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
                  e.preventDefault()
                  onOpen()
                }}
              >
                {payload.name}
              </a>
            </h2>
            <p className="by">{[payload.author, payload.version].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        <p className="description">{payload.description}</p>
        <div className="actions">
          <PickButton name={payload.name} picked={picked} onPick={onPick} />
          <StarToggle name={payload.name} {...star} />
        </div>
        <p className="meta">
          <span>
            GitHub <span aria-hidden="true">★ </span>
            {payload.crate.stars}
            <span className="sr-only"> {t('stars')}</span>
          </span>
          <span>
            {t(isNew ? 'New' : 'Updated')} {date}
          </span>
        </p>
      </article>
    </div>
  )
}
