import { useStar, repoOf } from './useStar.ts'

const TEXT = { idle: '★ Star from here', busy: 'Starring…', starred: '★ Starred', failed: '★ Try starring again' }

/** One press stars the repo. The first time it asks GitHub, which only lets Crate star repos. */
export function StarButton({ source, name }: { source: string; name: string }) {
  const { status, star } = useStar(repoOf(source))
  if (!repoOf(source)) return null
  return (
    <button className="button" aria-label={`${TEXT[status]}: ${name}`} disabled={status === 'busy' || status === 'starred'} onClick={star}>
      {TEXT[status]}
    </button>
  )
}
