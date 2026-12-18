import type { CSSProperties } from 'react'
import { Icon, tapeColor } from './Card.tsx'
import { type Entry, LISTS, repoUrl } from './catalog.ts'
import { PickButton, type PickProps } from './PickButton.tsx'
import { ReleaseNotes } from './ReleaseNotes.tsx'
import { Sheet } from './Sheet.tsx'
import { StarButton } from './StarButton.tsx'

const LIST_NOTES: Record<string, string> = {
  curated: 'In Crate because its GitHub repo has 50 stars or more.',
  love: 'In Needs love: under 50 stars and still being worked on. A star helps.',
}

interface PayloadSheetProps extends PickProps {
  payload: Entry
  icon?: string
  onClose: () => void
}

export function PayloadSheet({ payload, icon, onClose, picked, onPick }: PayloadSheetProps) {
  const rows: [string, string | undefined][] = [
    ['Version', payload.version],
    ['Author', payload.author],
    ['Stars', String(payload.crate.stars)],
    ['Updated', payload.last_update],
    ['Last commit', payload.crate.last_commit],
    ['File', payload.filename],
  ]

  return (
    <Sheet label={payload.name} onClose={onClose}>
      <span className="tape" style={{ '--tape': tapeColor(payload.category) } as CSSProperties}>
        {payload.category}
      </span>
      <div className="head">
        <Icon name={payload.name} src={icon} />
        <div className="title">
          <h2>{payload.name}</h2>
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
      {payload.crate.essential && (
        <p className="note">
          <strong>Essential, picked by Dang3rZone:</strong> {payload.crate.essential}
        </p>
      )}
      <p className="note">{LIST_NOTES[payload.crate.list]}</p>
      <div className="actions">
        <PickButton name={payload.name} picked={picked} onPick={onPick} />
        <StarButton source={payload.source} name={payload.name} />
        <a className="button" href={repoUrl(payload.source)} target="_blank" rel="noopener noreferrer">
          ★ Star on GitHub
        </a>
      </div>
      <p className="note">Star from here asks GitHub once, and Crate can then only star repos for you. Star on GitHub opens the repo instead.</p>
      <ReleaseNotes url={payload.url} version={payload.version} />
    </Sheet>
  )
}
