import { t } from './i18n.ts'
import type { StarProps } from './useStars.ts'

/** Star a payload on Crate. Press again to take the star back. */
export function StarToggle({ name, count, on, onToggle }: StarProps & { name: string }) {
  return (
    <button className="pick" aria-pressed={on} aria-label={t('Star on Crate: {name}, {n} stars', { name, n: count })} onClick={onToggle}>
      {on ? '★' : '☆'} {count}
    </button>
  )
}
