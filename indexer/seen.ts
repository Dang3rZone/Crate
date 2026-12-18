import type { Entry } from './types.ts'

/** Adds the day each payload was first listed. No id is forgotten, so one that drops out for a run doesn't come back as new. */
export function markSeen(kept: Entry[], known: Record<string, string>, today = new Date().toISOString().slice(0, 10)) {
  const seen = { ...Object.fromEntries(kept.map((p) => [p.id, today])), ...known }
  return { payloads: kept.map((p) => ({ ...p, crate: { ...p.crate, first_seen: seen[p.id] } })), seen }
}
