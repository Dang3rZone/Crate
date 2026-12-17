import { type Entry, initials } from './catalog.ts'

export function Card({ payload, icon }: { payload: Entry; icon?: string }) {
  return (
    <article className="card">
      {icon ? (
        <img className="icon" src={icon} alt="" />
      ) : (
        <span className="icon initials" aria-hidden="true">
          {initials(payload.name)}
        </span>
      )}
      <div className="info">
        <h2>{payload.name}</h2>
        <p className="description">{payload.description}</p>
        <p className="meta">
          <span>{payload.category}</span>
          <span aria-label={`${payload.crate.stars} stars`}>★ {payload.crate.stars}</span>
          <span>Updated {payload.last_update}</span>
        </p>
      </div>
    </article>
  )
}
