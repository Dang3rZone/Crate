import { useEffect, useState } from 'react'
import { AddGuide } from './AddGuide.tsx'
import { Card } from './Card.tsx'
import { PayloadSheet } from './PayloadSheet.tsx'
import { Safe } from './Safe.tsx'
import { TabIcon } from './TabIcon.tsx'
import { avatarUrl, type Catalog, DEFAULT_QUERY, inList, NEWS, type Query, readQuery, SORTS, type Sort, loadCatalog, select, sortOf, TABS, writeQuery } from './catalog.ts'
import logo from './crate.png'

const MIN_STARS = [0, 100, 500, 1000]

export function App() {
  const [catalog, setCatalog] = useState<Catalog>()
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState(() => readQuery(location.search))
  const [adding, setAdding] = useState(false)
  const update = (patch: Partial<Query>) => setQuery((q) => ({ ...q, ...patch }))

  useEffect(() => {
    loadCatalog().then(setCatalog, () => setFailed(true))
  }, [])
  useEffect(() => {
    history.replaceState(null, '', location.pathname + writeQuery(query))
  }, [query])

  const payloads = catalog?.payloads ?? []
  const categories = [...new Set(payloads.filter((p) => inList(p, query.list)).map((p) => p.category))].sort()
  const shown = select(payloads, query)
  const opened = payloads.find((p) => p.id === query.open)
  const iconOf = (p: (typeof payloads)[number]) => (p.icon_key && catalog?.icons[p.icon_key]) || avatarUrl(p.source)

  return (
    <main>
      <header>
        <h1>
          <img src={logo} alt="" />
          <span>
            Crate<small>by Dang3rZone</small>
          </span>
        </h1>
        <button className="button" onClick={() => setAdding(true)}>
          + Add to Payload Manager
        </button>
        <nav role="tablist">
          {TABS.map((l) => (
            <button key={l.id} role="tab" aria-selected={l.id === query.list} onClick={() => update({ list: l.id, category: '' })}>
              <TabIcon id={l.id} />
              {l.label}
            </button>
          ))}
        </nav>
      </header>
      <p>Find payloads here, add a list once, and Payload Manager installs and updates them on your PS5.</p>
      <search className="filters">
        <input type="search" aria-label="Search payloads" placeholder="What do you need?" value={query.q} onChange={(e) => update({ q: e.target.value })} />
        <div className="chips">
          {['', ...categories].map((c) => (
            <button key={c} aria-pressed={query.category === c} onClick={() => update({ category: c })}>
              {c || 'All'}
            </button>
          ))}
        </div>
        <select aria-label="Minimum stars" value={query.minStars} onChange={(e) => update({ minStars: Number(e.target.value) })}>
          {MIN_STARS.map((n) => (
            <option key={n} value={n}>
              {n ? `${n}+ stars` : 'Any stars'}
            </option>
          ))}
        </select>
        <select aria-label="Sort by" value={sortOf(query)} onChange={(e) => update({ sort: e.target.value as Sort })}>
          {Object.entries(SORTS).map(([id, s]) => (
            <option key={id} value={id}>
              {s.label}
            </option>
          ))}
        </select>
      </search>
      {failed && <p role="alert">The catalog couldn't be loaded. Try again in a moment.</p>}
      {!catalog && !failed && <p>Loading payloads…</p>}
      {catalog && (
        <p className="count" aria-live="polite">
          {shown.length ? `${shown.length} payloads` : 'Nothing matches.'}{' '}
          {!shown.length && (
            <button className="link" onClick={() => setQuery({ ...DEFAULT_QUERY, list: query.list })}>
              Clear filters
            </button>
          )}
          {query.list === NEWS && (
            <a className="link" href="feed.xml">
              Follow in a feed reader
            </a>
          )}
        </p>
      )}
      <section className="grid" role="tabpanel">
        {shown.map((p) => (
          <Safe key={p.id}>
            <Card
              payload={p}
              icon={iconOf(p)}
              href={location.pathname + writeQuery({ ...query, open: p.id })}
              onOpen={() => update({ open: p.id })}
            />
          </Safe>
        ))}
      </section>
      {opened && (
        <Safe>
          <PayloadSheet payload={opened} icon={iconOf(opened)} onClose={() => update({ open: '' })} />
        </Safe>
      )}
      {adding && <AddGuide onClose={() => setAdding(false)} />}
    </main>
  )
}
