import { mkdir, writeFile } from 'node:fs/promises'
import { build, repoKey } from './build.ts'
import { fetchStars } from './github.ts'
import type { Catalog } from './types.ts'

const ATLAS = 'https://raw.githubusercontent.com/lucaszhongsj/ps5-payloads-atlas/HEAD/payloads.json'
const MIRROR = 'https://itsplk.github.io/ps5-payloads-mirror/payloads_v2.json'
const MIN_STARS = 50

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
const { kept, dropped } = build(atlas.payloads, mirror.payloads, await fetchStars(repos, token), MIN_STARS)

const mirrorIcons = mirror.icons_url
  ? (await getJson<{ icons: Record<string, string> }>(new URL(mirror.icons_url, MIRROR).href)).icons
  : {}
const icons = Object.fromEntries(kept.flatMap((p) => (p.icon_key && mirrorIcons[p.icon_key] ? [[p.icon_key, mirrorIcons[p.icon_key]]] : [])))

await mkdir('dist', { recursive: true })
await writeFile('dist/catalog.json', JSON.stringify({ name: 'Crate', payloads: kept }))
await writeFile('dist/payloads.json', JSON.stringify({ name: 'Crate', icons_url: 'icons.json', payloads: kept.map(({ stars, ...p }) => p) }))
await writeFile('dist/icons.json', JSON.stringify({ icons }))

console.log(`Kept ${kept.length} of ${all.length}, dropped ${dropped.length}:`)
for (const line of dropped) console.log(`  ${line}`)
