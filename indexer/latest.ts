import type { Entry } from './types.ts'

const RECENT_DAYS = 30

/** A date as 2026-12-17, in the last 30 days. */
export const isRecent = (date: string) => date >= new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString().slice(0, 10)

/** The last thing that happened to a payload: it joined Crate in the last 30 days, or else its last update. */
export function latest(p: Entry): { date: string; isNew: boolean } {
  const { first_seen = '' } = p.crate
  const isNew = first_seen >= p.last_update && isRecent(first_seen)
  return { date: isNew ? first_seen : p.last_update, isNew }
}
