import type { CSSProperties } from 'react'
import { Icon, tapeColor } from './Card.tsx'
import { type Entry, LISTS, repoUrl } from './catalog.ts'
import { PickButton, type PickProps } from './PickButton.tsx'
import { ReleaseNotes } from './ReleaseNotes.tsx'
import { Sheet } from './Sheet.tsx'
import { StarToggle } from './StarToggle.tsx'
import type { StarProps } from './useStars.ts'
import { t } from './i18n.ts'

const LIST_NOTES: Record<string, string> = {
  curated: 'In Crate because its GitHub repo has 50 stars or more.',
  love: 'In Needs love: under 50 stars and still being worked on. A star helps.',
}

interface PayloadSheetProps extends PickProps {
  payload: Entry
  icon?: string
  onClose: () => void
  star: StarProps
}

export function PayloadSheet({ payload, icon, onClose, picked, onPick, star }: PayloadSheetProps) {
  const rows: [string, string | undefined][] = [
    [t('Version'), payload.version],
    [t('Author'), payload.author],
    [t('GitHub stars'), String(payload.crate.stars)],
    [t('Crate stars'), String(star.count)],
    [t('Updated'), payload.last_update],
    [t('Last commit'), payload.crate.last_commit],
    [t('File'), payload.filename],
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
          <p className={`stamp-inline stamp-${payload.crate.list}`}>{t(LISTS.find((l) => l.id === payload.crate.list)?.label ?? '')}</p>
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
          <strong>{t('Essential, picked by Dang3rZone:')}</strong> {payload.crate.essential}
        </p>
      )}
      <p className="note">{t(LIST_NOTES[payload.crate.list] ?? '')}</p>
      <div className="actions">
        <PickButton name={payload.name} picked={picked} onPick={onPick} />
        <StarToggle name={payload.name} {...star} />
        <a className="button" href={repoUrl(payload.source)} target="_blank" rel="noopener noreferrer">
          {t('★ Star on GitHub')}
        </a>
      </div>
      <ReleaseNotes url={payload.url} version={payload.version} />
    </Sheet>
  )
}
