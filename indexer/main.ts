import { mkdir, writeFile } from 'node:fs/promises'
import { build, keyIcons, repoKey, report } from './build.ts'
import { ESSENTIALS, markEssentials } from './essentials.ts'
import { feed } from './feed.ts'
import { fetchRepos } from './github.ts'
import { dropReplaced, REPLACED } from './replaced.ts'
import seed from './seed.json' with { type: 'json' }
import { markSeen } from './seen.ts'
import type { Catalog, Entry, List, Payload, Source } from './types.ts'

// Priority order. The first two are the community catalogs Payload Manager users already rely on.
const SOURCES: Omit<Source, 'payloads'>[] = [
  { id: 'atlas', url: 'https://raw.githubusercontent.com/lucaszhongsj/ps5-payloads-atlas/HEAD/payloads.json', trusted: true },
  { id: 'mirror', url: 'https://itsplk.github.io/ps5-payloads-mirror/payloads_v2.json', trusted: true },
  { id: 'linkcentralizer', url: 'https://pedrohti.github.io/ps5-payloads-source/payloads.json' },
  { id: 'thewizwiki', url: 'https://thewizwikii.github.io/ps5-custom-payloads/payloads.json' },
]
// First list a payload fits wins. Each list is a Payload Manager source.
// 50 stars means a payload has proven itself, so it stays however quiet it gets.
const LISTS: List[] = [
  { id: 'curated', name: 'Crate', file: 'payloads.json', minStars: 50, activeDays: Infinity },
  { id: 'love', name: 'Crate: needs love', file: 'love.json', minStars: 0, activeDays: 90 },
]

const SITE = 'https://dang3rzone.github.io/Crate/'
const SEEN = `${SITE}seen.json`

const token = process.env.GITHUB_TOKEN
if (!token) throw new Error('GITHUB_TOKEN is required')

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return res.json() as Promise<T>
}

const icons = new Map<string, string>()

/** A source that fails to load is skipped for this run, so one outage can't stop the catalog. */
async function load(source: Omit<Source, 'payloads'>): Promise<Source> {
  try {
    const catalog = await getJson<Catalog | Payload[]>(source.url)
    const { payloads, icons_url } = Array.isArray(catalog) ? { payloads: catalog, icons_url: undefined } : catalog
    const map = icons_url
      ? (await getJson<{ icons: Record<string, string> }>(new URL(icons_url, source.url).href).catch(() => ({ icons: {} }))).icons
      : {}
    return { ...source, payloads: keyIcons(payloads, map, icons) }
  } catch (e) {
    console.log(`Skipped source ${source.id}: ${(e as Error).message}`)
    return { ...source, payloads: [] }
  }
}

/**
 * First seen dates only live in the published seen.json, so a failed read stops the run instead of making every payload new.
 * Until it's published once, they start from the atlas history, where 2026-10-30 means that day or earlier.
 */
async function loadSeen(): Promise<Record<string, string>> {
  const res = await fetch(SEEN)
  if (res.status === 404) return seed
  if (!res.ok) throw new Error(`${SEEN}: ${res.status}`)
  return res.json()
}

const known = await loadSeen()
const sources = await Promise.all(SOURCES.map(load))
const all = sources.flatMap((s) => s.payloads)
const repos = [...new Set(all.map((p) => typeof p.source === 'string' && repoKey(p.source)).filter((r) => typeof r === 'string'))]
const built = build(sources, await fetchRepos(repos, token), LISTS)
const current = dropReplaced(built.kept, REPLACED)
const { payloads, missing } = markEssentials(current.payloads, ESSENTIALS)
const { payloads: kept, seen } = markSeen(payloads, known)
const dropped = [...built.dropped, ...current.dropped]

await mkdir('dist', { recursive: true })
await writeFile('dist/catalog.json', JSON.stringify({ name: 'Crate', payloads: kept }))
// A Payload Manager source carries only Payload Manager's fields, so Crate's own go.
const source = (name: string, payloads: Entry[]) =>
  JSON.stringify({ name, icons_url: 'icons.json', payloads: payloads.map(({ crate, ...p }) => p) })
const byList = Map.groupBy(kept, (p) => p.crate.list)
for (const list of LISTS) await writeFile(`dist/${list.file}`, source(list.name, byList.get(list.id) ?? []))
await writeFile('dist/essentials.json', source('Crate: essentials', kept.filter((p) => p.crate.essential)))
await writeFile('dist/report.json', JSON.stringify(report(sources, LISTS, kept, dropped), null, 2))
await writeFile('dist/feed.xml', feed(kept, SITE))
await writeFile('dist/seen.json', JSON.stringify(seen))
const used = new Set(kept.map((p) => p.icon_key))
await writeFile('dist/icons.json', JSON.stringify({ icons: Object.fromEntries([...icons].filter(([k]) => used.has(k))) }))

const counts = LISTS.map((l) => `${l.id} ${byList.get(l.id)?.length ?? 0}`).join(', ')
console.log(`Kept ${kept.length} of ${all.length} (${counts}), dropped ${dropped.length}:`)
for (const line of dropped) console.log(`  ${line}`)
if (missing.length) console.log(`Essentials not in the catalog: ${missing.join(', ')}`)
