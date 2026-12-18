import type { TABS } from './catalog.ts'

type Tab = (typeof TABS)[number]['id']

// Line drawings on a 24 by 24 grid. A new tab doesn't compile until it has one.
const DRAWINGS: Record<Tab, string> = {
  // A star: the ones to get first.
  essentials: 'M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.3-5.6-3.2-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z',
  // A slatted crate.
  curated: 'M4 5h16v14H4zM4 9.7h16M4 14.3h16M8 5v14M16 5v14',
  // A heart.
  love: 'M12 20S4 15 4 9.2C4 6.5 6 5 8 5c1.8 0 3.2 1 4 2.6C12.8 6 14.2 5 16 5c2 0 4 1.5 4 4.2C20 15 12 20 12 20z',
  // A megaphone.
  news: 'M4 10v4h3l9 5V5l-9 5zM19 9.5c1.3 1.5 1.3 3.5 0 5M7 14l1.5 5H11l-1-4',
  // A ticked list.
  mine: 'M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17M11 6h10M11 12h10M11 18h10',
}

export function TabIcon({ id }: { id: Tab }) {
  return (
    <svg className={`tab-${id}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={DRAWINGS[id]} />
    </svg>
  )
}
