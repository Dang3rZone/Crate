import { useEffect, useState } from 'react'
import { Card } from './Card.tsx'
import { type Catalog, LISTS, loadCatalog } from './catalog.ts'

export function App() {
  const [catalog, setCatalog] = useState<Catalog>()
  const [failed, setFailed] = useState(false)
  const [list, setList] = useState<string>(LISTS[0].id)

  useEffect(() => {
    loadCatalog().then(setCatalog, () => setFailed(true))
  }, [])

  const shown = (catalog?.payloads ?? [])
    .filter((p) => p.crate.list === list)
    .sort((a, b) => b.crate.stars - a.crate.stars)

  return (
    <main>
      <header>
        <h1>Crate</h1>
        <nav role="tablist">
          {LISTS.map((l) => (
            <button key={l.id} role="tab" aria-selected={l.id === list} onClick={() => setList(l.id)}>
              {l.label}
            </button>
          ))}
        </nav>
      </header>
      {failed && <p role="alert">The catalog couldn't be loaded. Try again in a moment.</p>}
      {!catalog && !failed && <p>Loading payloads…</p>}
      <section className="grid" role="tabpanel">
        {shown.map((p) => (
          <Card key={p.id} payload={p} icon={p.icon_key && catalog?.icons[p.icon_key]} />
        ))}
      </section>
    </main>
  )
}
