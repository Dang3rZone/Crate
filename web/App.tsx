import { type KeyboardEvent, useEffect, useState } from 'react'
import { AddGuide } from './AddGuide.tsx'
import { Card } from './Card.tsx'
import { MyList } from './MyList.tsx'
import { PayloadSheet } from './PayloadSheet.tsx'
import { Safe } from './Safe.tsx'
import { TabIcon } from './TabIcon.tsx'
import { avatarUrl, type Catalog, DEFAULT_QUERY, inList, MINE, NEWS, type Query, readQuery, SORTS, type Sort, loadCatalog, select, sortOf, TABS, writeQuery } from './catalog.ts'
import logo from './crate.png'
import { useMyList } from './useMyList.ts'
import { useStars } from './useStars.ts'
import { HOME, IN_ES, otherLanguage, pickLanguage, t } from './i18n.ts'

const MIN_STARS = [0, 100, 500, 1000]
/** The GitHub form for a payload request. A GitHub account is expected, the same one that stars a dev's repo. */
export const SUGGEST = 'https://github.com/Dang3rZone/Crate/issues/new?template=payload.yml'

export function App() {
  const [catalog, setCatalog] = useState<Catalog>()
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState(() => readQuery(location.search))
  const [adding, setAdding] = useState(false)
  const mine = useMyList()
  const stars = useStars()
  const update = (patch: Partial<Query>) => setQuery((q) => ({ ...q, ...patch }))

  useEffect(() => {
    loadCatalog().then(setCatalog, () => setFailed(true))
  }, [])
  // index.html keeps the about text hidden until the store has something to show above it.
  useEffect(() => {
    if (catalog || failed) document.documentElement.classList.add('ready')
  }, [catalog, failed])
  useEffect(() => {
    history.replaceState(null, '', location.pathname + writeQuery(query))
  }, [query])

  const payloads = catalog?.payloads ?? []
  const categories = [...new Set(payloads.filter((p) => inList(p, query.list, mine.ids)).map((p) => p.category))].sort()
  const shown = select(payloads, query, mine.ids, stars.counts)
  const opened = payloads.find((p) => p.id === query.open)
  const iconOf = (p: (typeof payloads)[number]) => (p.icon_key && catalog?.icons[p.icon_key]) || avatarUrl(p.source)
  // Arrow keys move between tabs and open the one they land on. Tab goes on to the search.
  const moveTab = (e: KeyboardEvent<HTMLElement>) => {
    const at = TABS.findIndex((t) => t.id === query.list)
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: TABS.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const tab = TABS[(to + TABS.length) % TABS.length]
    update({ list: tab.id, category: '' })
    e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[TABS.indexOf(tab)]?.focus()
  }
  const pick = (p: (typeof payloads)[number]) => ({
    picked: mine.ids.includes(p.id),
    onPick: () => mine.toggle(p.id),
    star: { count: stars.counts[p.id] ?? 0, on: stars.starred(p.id), onToggle: () => stars.toggle(p.id) },
  })

  return (
    <main>
      <header>
        <div className="brand">
          <h1>
            <img src={logo} alt="" />
            <span>
              Crate<small>{t('by Dang3rZone')}</small>
            </span>
          </h1>
          <a className="star-crate" href="https://github.com/Dang3rZone/Crate" target="_blank" rel="noopener noreferrer">
            {t('Did Crate help you?')} <span aria-hidden="true">★</span> {t('Star it on GitHub')}
          </a>
        </div>
        <button className="button" onClick={() => setAdding(true)}>
          {t('+ Add to Payload Manager')}
        </button>
        <a className="button secondary" href={SUGGEST} target="_blank" rel="noopener noreferrer">
          {t('Suggest a payload')}
        </a>
        <nav role="tablist" aria-label={t('Lists')} onKeyDown={moveTab}>
          {TABS.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={l.id === query.list}
              tabIndex={l.id === query.list ? 0 : -1}
              onClick={() => update({ list: l.id, category: '' })}
            >
              <TabIcon id={l.id} />
              {t(l.label)}
            </button>
          ))}
        </nav>
      </header>
      <p>{t('Find payloads here, add a list once, and Payload Manager installs and updates them on your PS5.')}</p>
      <search className="filters">
        <input type="search" aria-label={t('Search payloads')} placeholder={t('What do you need?')} value={query.q} onChange={(e) => update({ q: e.target.value })} />
        <div className="chips">
          {['', ...categories].map((c) => (
            <button key={c} aria-pressed={query.category === c} onClick={() => update({ category: c })}>
              {c || t('All')}
            </button>
          ))}
        </div>
        <select aria-label={t('Minimum stars')} value={query.minStars} onChange={(e) => update({ minStars: Number(e.target.value) })}>
          {MIN_STARS.map((n) => (
            <option key={n} value={n}>
              {n ? t('{n}+ stars', { n }) : t('Any stars')}
            </option>
          ))}
        </select>
        <select aria-label={t('Sort by')} value={sortOf(query)} onChange={(e) => update({ sort: e.target.value as Sort })}>
          {Object.entries(SORTS).map(([id, s]) => (
            <option key={id} value={id}>
              {t(s.label)}
            </option>
          ))}
        </select>
      </search>
      {failed && <p role="alert">{t("The catalog couldn't be loaded. Try again in a moment.")}</p>}
      {mine.error === 'open' && <p role="alert">{t("That edit link couldn't be opened. Try it again in a moment.")}</p>}
      {mine.error === 'full' && <p role="alert">{t('Your list is full. Take a payload off it to save it again.')}</p>}
      {mine.error === 'many' && (
        <p role="alert">
          {t('Too many new lists were made from your network today. Your picks stay in this browser and save when you come back tomorrow, or open your private edit link to use a list you already have.')}
        </p>
      )}
      {mine.error === 'save' && (
        <p role="alert">
          {t("Your list couldn't be saved.")}{' '}
          <button className="link" onClick={mine.retry}>
            {t('Try again')}
          </button>
        </p>
      )}
      {query.list === MINE && <MyList {...mine} />}
      {!catalog && !failed && (
        // Card-shaped placeholders hold the page's height, so the footer stays put until the payloads arrive.
        <div className="loading" role="status">
          <p>{t('Loading payloads…')}</p>
          <div className="grid" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="card placeholder" />
            ))}
          </div>
        </div>
      )}
      {catalog && (query.list !== MINE || mine.ids.length > 0) && (
        <p className="count" aria-live="polite">
          {shown.length ? t('{n} payloads', { n: shown.length }) : t('Nothing matches.')}{' '}
          {!shown.length && (
            <button className="link" onClick={() => setQuery({ ...DEFAULT_QUERY, list: query.list })}>
              {t('Clear filters')}
            </button>
          )}
          {!shown.length && (
            <>
              {' '}
              <a className="link" href={SUGGEST} target="_blank" rel="noopener noreferrer">
                {t('Suggest a payload')}
              </a>
            </>
          )}
          {query.list === NEWS && (
            <a className="link" href={new URL('feed.xml', HOME).href}>
              {t('Follow in a feed reader')}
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
              {...pick(p)}
            />
          </Safe>
        ))}
      </section>
      {opened && (
        <Safe>
          <PayloadSheet payload={opened} icon={iconOf(opened)} onClose={() => update({ open: '' })} {...pick(opened)} />
        </Safe>
      )}
      <footer>
        <p>
          {t('Missing a payload?')}{' '}
          <a href={SUGGEST} target="_blank" rel="noopener noreferrer">
            {t('Suggest it on GitHub')}
          </a>
          {t(', and Dang3rZone reads every request.')}
        </p>
        {/* Each language names itself, so it isn't translated. */}
        <p>
          {IN_ES ? (
            <a href={otherLanguage()} hrefLang="en" lang="en" onClick={() => pickLanguage('en')}>
              English
            </a>
          ) : (
            <a href={otherLanguage()} hrefLang="es" lang="es" onClick={() => pickLanguage('es')}>
              Español
            </a>
          )}
        </p>
      </footer>
      {adding && <AddGuide myUrl={mine.url} onClose={() => setAdding(false)} />}
    </main>
  )
}
