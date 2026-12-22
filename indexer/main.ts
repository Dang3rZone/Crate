import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { build, keyIcons, repoKey, report } from './build.ts'
import { readCommunity } from './community.ts'
import { ESSENTIALS, markEssentials } from './essentials.ts'
import { feed } from './feed.ts'
import { iconFile } from './icons.ts'
import { fetchRepos } from './github.ts'
import { dropReplaced, REPLACED } from './replaced.ts'
import { ASSET_FILES, ASSETS, hasPage, LANGS, page, pagePath, sitemap } from './pages.ts'
import { follow, latestReleases, releaseRepo } from './releases.ts'
import { markSeen } from './seen.ts'
import { source } from './source.ts'
import type { Catalog, List, Payload, Source } from './types.ts'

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

// First seen dates only live in the published seen.json, so a failed read stops the run instead of making every payload new.
// The oldest ones say 2026-10-30, which means that day or earlier.
const known = await getJson<Record<string, string>>(SEEN)
const community = await readCommunity('community', token)
const loaded = [
  ...(await Promise.all(SOURCES.map(load))),
  { id: 'community', url: 'https://github.com/Dang3rZone/Crate/tree/main/community', payloads: community.payloads },
]
// Catalogs can be days behind, so each payload downloaded from its own repo follows that repo's latest release.
const releases = await latestReleases([...new Set(loaded.flatMap((s) => s.payloads.map(releaseRepo)).filter((r) => r !== undefined))], token)
const sources = loaded.map((s) => ({
  ...s,
  payloads: s.payloads.map((p) => {
    const release = releases.get(releaseRepo(p) ?? '')
    return release ? follow(p, release) : p
  }),
}))
const all = sources.flatMap((s) => s.payloads)
const before = loaded.flatMap((s) => s.payloads)
const followed = all.filter((p, i) => p !== before[i]).length
console.log(`Read ${releases.size} latest releases, ${followed} entries moved to a newer one`)
const repos = [...new Set(all.map((p) => typeof p.source === 'string' && repoKey(p.source)).filter((r) => typeof r === 'string'))]
const built = build(sources, await fetchRepos(repos, token), LISTS)
const current = dropReplaced(built.kept, REPLACED)
const { payloads, missing } = markEssentials(current.payloads, ESSENTIALS)
const { payloads: kept, seen } = markSeen(payloads, known)
const dropped = [...community.dropped, ...built.dropped, ...current.dropped]

// Icons the kept payloads use: all of them in icons.json for Payload Manager, and one file each for the store.
const used = new Set(kept.map((p) => p.icon_key))
const keptIcons = [...icons].filter(([k]) => used.has(k))
const iconPaths: Record<string, string> = {}
await mkdir('dist/icons', { recursive: true })
for (const [key, data] of keptIcons) {
  const file = iconFile(key, data)
  if (!file) continue
  await writeFile(`dist/icons/${file.name}`, file.bytes)
  iconPaths[key] = `icons/${file.name}`
}
await writeFile('dist/catalog.json', JSON.stringify({ name: 'Crate', payloads: kept, icons: iconPaths }))
const byList = Map.groupBy(kept, (p) => p.crate.list)
for (const list of LISTS) await writeFile(`dist/${list.file}`, JSON.stringify(source(list.name, byList.get(list.id) ?? [])))
await writeFile('dist/essentials.json', JSON.stringify(source('Crate: essentials', kept.filter((p) => p.crate.essential))))
await writeFile('dist/report.json', JSON.stringify(report(sources, LISTS, kept, dropped), null, 2))
await writeFile('dist/feed.xml', feed(kept, SITE))
await writeFile('dist/seen.json', JSON.stringify(seen))
await writeFile('dist/sitemap.xml', sitemap(kept, SITE))
await mkdir(`dist/${ASSETS}`, { recursive: true })
for (const [from, to] of ASSET_FILES) await copyFile(from, `dist/${ASSETS}${to}`)
for (const p of kept.filter(hasPage)) {
  for (const lang of LANGS) {
    await mkdir(`dist/${pagePath(p, lang)}`, { recursive: true })
    await writeFile(`dist/${pagePath(p, lang)}index.html`, page(p, kept, LISTS, SITE, lang))
  }
}
await writeFile('dist/icons.json', JSON.stringify({ icons: Object.fromEntries(keptIcons) }))

const counts = LISTS.map((l) => `${l.id} ${byList.get(l.id)?.length ?? 0}`).join(', ')
console.log(`Kept ${kept.length} of ${all.length} (${counts}), dropped ${dropped.length}:`)
for (const line of dropped) console.log(`  ${line}`)
if (missing.length) console.log(`Essentials not in the catalog: ${missing.join(', ')}`)
