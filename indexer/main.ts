import { mkdir, writeFile } from 'node:fs/promises'
import { build, repoKey } from './build.ts'
import { fetchRepos } from './github.ts'
import type { Catalog, List } from './types.ts'

const ATLAS = 'https://raw.githubusercontent.com/lucaszhongsj/ps5-payloads-atlas/HEAD/payloads.json'
const MIRROR = 'https://itsplk.github.io/ps5-payloads-mirror/payloads_v2.json'
// First list a payload fits wins. Each list is a Payload Manager source.
// 50 stars means a payload has proven itself, so it stays however quiet it gets.
const LISTS: List[] = [
  { id: 'curated', name: 'Crate', file: 'payloads.json', minStars: 50, activeDays: Infinity },
  { id: 'love', name: 'Crate: needs love', file: 'love.json', minStars: 0, activeDays: 90 },
]

const token = process.env.GITHUB_TOKEN
if (!token) throw new Error('GITHUB_TOKEN is required')

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return res.json() as Promise<T>
}

const [atlas, mirror] = await Promise.all([getJson<Catalog>(ATLAS), getJson<Catalog>(MIRROR)])
const all = [...atlas.payloads, ...mirror.payloads]
const repos = [...new Set(all.map((p) => repoKey(p.source)).filter((r) => r !== undefined))]
const { kept, dropped } = build(atlas.payloads, mirror.payloads, await fetchRepos(repos, token), LISTS)

const mirrorIcons = mirror.icons_url
  ? (await getJson<{ icons: Record<string, string> }>(new URL(mirror.icons_url, MIRROR).href)).icons
  : {}
const icons = Object.fromEntries(kept.flatMap((p) => (p.icon_key && mirrorIcons[p.icon_key] ? [[p.icon_key, mirrorIcons[p.icon_key]]] : [])))

await mkdir('dist', { recursive: true })
await writeFile('dist/catalog.json', JSON.stringify({ name: 'Crate', payloads: kept }))
const byList = Map.groupBy(kept, (p) => p.crate.list)
for (const list of LISTS) {
  const payloads = (byList.get(list.id) ?? []).map(({ crate, ...p }) => p)
  await writeFile(`dist/${list.file}`, JSON.stringify({ name: list.name, icons_url: 'icons.json', payloads }))
}
await writeFile('dist/icons.json', JSON.stringify({ icons }))

const counts = LISTS.map((l) => `${l.id} ${byList.get(l.id)?.length ?? 0}`).join(', ')
console.log(`Kept ${kept.length} of ${all.length} (${counts}), dropped ${dropped.length}:`)
for (const line of dropped) console.log(`  ${line}`)
