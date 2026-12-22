import { createHash } from 'node:crypto'
import { unifyCategories } from './categories.ts'
import type { Entry, List, Payload, Repo, Source } from './types.ts'

export function repoKey(source: string): string | undefined {
  const m = /github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(source)
  return m ? `${m[1]}/${m[2].replace(/\.git$/, '')}`.toLowerCase() : undefined
}

const DAY = 86_400_000
const parts = (v: string) => v.split(/\D+/).filter(Boolean).map(Number)

export function isNewer(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return d > 0
  }
  return false
}

const REQUIRED = ['id', 'name', 'filename', 'url', 'source', 'version', 'last_update'] as const
// A checksum is optional, as in Payload Manager, but a malformed one would make it reject the entry.
const isValid = (p: Payload) =>
  REQUIRED.every((k) => typeof p[k] === 'string' && p[k]) && (p.checksum === undefined || /^[0-9a-f]{64}$/i.test(p.checksum))

/**
 * Some sources leave out ids, so they get one from the name, shaped like Payload Manager's ids.
 * "stable" is dropped, so "ps5upload (stable)" meets the "ps5upload" other sources list and the newer one wins.
 */
const withId = (p: Payload): Payload =>
  p.id || typeof p.name !== 'string'
    ? p
    : { ...p, id: p.name.toLowerCase().replace(/\bstable\b/g, '').replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') }

/** Sources write dates as 2026-12-17, as a full timestamp or as 17.12.2026. Payload Manager expects the first. */
const isoDate = (d: string) => d.replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, '$3-$2-$1').slice(0, 10)

/** A download that comes from the releases of the same repo the stars were counted on. */
const fromOwnRelease = (p: Payload) =>
  /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases\/download\//i.test(p.url) && repoKey(p.url) === repoKey(p.source)

/** Keys icons by their content, so icons from different sources never collide and repeats are stored once. */
export function keyIcons(payloads: Payload[], icons: Record<string, string>, into: Map<string, string>): Payload[] {
  return payloads.map(({ icon_key, ...p }) => {
    const data = icon_key && icons[icon_key]
    if (!data) return p
    const key = createHash('sha256').update(data).digest('hex').slice(0, 16)
    into.set(key, data)
    return { ...p, icon_key: key }
  })
}

/** Sources come in priority order: on a version tie the earlier source wins. */
export function build(sources: Source[], repos: Map<string, Repo>, lists: List[], now = Date.now()) {
  const dropped: string[] = []
  const byId = new Map<string, Payload>()
  const iconById = new Map<string, string>()
  const iconByRepo = new Map<string, string>()
  for (const source of sources) {
    for (const p of source.payloads.map(withId)) {
      if (!isValid(p)) dropped.push(`${p.id ?? '?'}: invalid entry in ${source.id}`)
      else if (!source.trusted && !fromOwnRelease(p)) dropped.push(`${p.id}: download not from its repo's releases in ${source.id}`)
      else {
        const seen = byId.get(p.id)
        if (!seen || isNewer(p.version, seen.version)) byId.set(p.id, p)
        if (!p.icon_key) continue
        if (!iconById.has(p.id)) iconById.set(p.id, p.icon_key)
        const repo = repoKey(p.source)
        if (repo && !iconByRepo.has(repo)) iconByRepo.set(repo, p.icon_key)
      }
    }
  }

  // Two ids with the same checksum are the same file listed twice: the earlier one stays.
  const bySum = new Map<string, string>()
  const unique = [...byId.values()].filter((p) => {
    const sum = p.checksum?.toLowerCase()
    const first = sum && bySum.get(sum)
    if (first) dropped.push(`${p.id}: same file as ${first}`)
    else if (sum) bySum.set(sum, p.id)
    return !first
  })

  const kept: Entry[] = []
  for (const p of unique) {
    const key = repoKey(p.source)
    const repo = key && repos.get(key)
    if (!key) dropped.push(`${p.id}: no GitHub source`)
    else if (!repo) dropped.push(`${p.id}: repo not found`)
    else {
      const days = (now - Date.parse(repo.lastCommit)) / DAY
      const list = lists.find((l) => repo.stars >= l.minStars && days <= l.activeDays)
      const last_commit = repo.lastCommit.slice(0, 10)
      if (!list) dropped.push(`${p.id}: ${repo.stars} stars, last commit ${last_commit}`)
      else {
        const icon_key = iconById.get(p.id) ?? iconByRepo.get(key)
        const crate = { list: list.id, stars: repo.stars, last_commit }
        kept.push({ ...p, last_update: isoDate(p.last_update), ...(icon_key && { icon_key }), crate })
      }
    }
  }
  return { kept: unifyCategories(kept).sort((a, b) => a.id.localeCompare(b.id)), dropped }
}

/** What a run did, published next to the catalog so anyone can see why a payload is in or out. */
export function report(sources: Source[], lists: List[], kept: Entry[], dropped: string[], now = new Date()) {
  return {
    built: now.toISOString(),
    sources: sources.map(({ id, url, trusted, payloads }) => ({ id, url, trusted: !!trusted, entries: payloads.length })),
    // JSON has no Infinity, so a list without an activity limit says null.
    lists: lists.map(({ id, minStars, activeDays }) => ({
      id,
      minStars,
      activeDays: Number.isFinite(activeDays) ? activeDays : null,
      kept: kept.filter((p) => p.crate.list === id).length,
    })),
    dropped,
  }
}
