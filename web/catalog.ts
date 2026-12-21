import { isRecent, latest } from '../indexer/latest.ts'
import type { Entry } from '../indexer/types.ts'
import { HOME } from './i18n.ts'

export type { Entry }
export interface Catalog {
  payloads: Entry[]
  /** Icon key to the icon's own file. */
  icons: Record<string, string>
}

// Each list is also a Payload Manager source, published next to the store.
export const LISTS = [
  { id: 'essentials', label: 'Essentials', file: 'essentials.json', about: 'A starter set picked by Dang3rZone' },
  { id: 'curated', label: 'Crate', file: 'payloads.json', about: 'Payloads with 50 stars or more' },
  { id: 'love', label: 'Needs love', file: 'love.json', about: 'Smaller payloads still being worked on' },
] as const

// What the feed holds, across every list. It's only a tab in the store, not a Payload Manager source.
export const NEWS = 'news'
/** The visitor's own list, see useMyList. */
export const MINE = 'mine'
export const TABS = [...LISTS, { id: NEWS, label: "What's new" }, { id: MINE, label: 'My list' }] as const

async function json<T>(file: string): Promise<T> {
  const res = await fetch(new URL(file, HOME).href)
  if (!res.ok) throw new Error(`${file}: ${res.status}`)
  return res.json()
}

/** One file before the payloads show. Each icon is its own image, loaded as its card comes into view. */
export async function loadCatalog(): Promise<Catalog> {
  const { payloads, icons = {} } = await json<{ payloads: Entry[]; icons?: Record<string, string> }>('catalog.json')
  return { payloads, icons: Object.fromEntries(Object.entries(icons).map(([key, path]) => [key, new URL(path, HOME).href])) }
}

export const initials = (name: string) =>
  name
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

/** Essentials are picked by hand, My list by the visitor, What's new goes by date, the other lists come from the payload's stars and activity. */
export function inList(p: Entry, list: string, mine: string[] = []): boolean {
  if (list === MINE) return mine.includes(p.id)
  if (list === 'essentials') return !!p.crate.essential
  if (list === NEWS) return isRecent(latest(p).date)
  return p.crate.list === list
}

/** Crate stars by payload id, from the Worker. */
type Counts = Record<string, number>

export const SORTS = {
  stars: { label: 'Most stars', compare: (a: Entry, b: Entry) => b.crate.stars - a.crate.stars },
  crate: { label: 'Most starred on Crate', compare: (a: Entry, b: Entry, c: Counts) => (c[b.id] ?? 0) - (c[a.id] ?? 0) || b.crate.stars - a.crate.stars },
  updated: { label: 'Recently updated', compare: (a: Entry, b: Entry) => latest(b).date.localeCompare(latest(a).date) },
  name: { label: 'Name', compare: (a: Entry, b: Entry) => a.name.localeCompare(b.name) },
}
export type Sort = keyof typeof SORTS

export interface Query {
  list: string
  open: string
  q: string
  category: string
  minStars: number
  /** Empty until someone picks one, so What's new can start with the latest. */
  sort: Sort | ''
}

export const DEFAULT_QUERY: Query = { list: 'curated', open: '', q: '', category: '', minStars: 0, sort: '' }

export const sortOf = (query: Query): Sort => query.sort || (query.list === NEWS ? 'updated' : 'stars')

// The query lives in the URL, so a search can be shared. Defaults are left out to keep links short.
const PARAMS = { list: 'list', open: 'p', q: 'q', category: 'cat', minStars: 'stars', sort: 'sort' } as const

export function readQuery(search: string): Query {
  const params = new URLSearchParams(search)
  const get = (k: keyof Query) => params.get(PARAMS[k])
  const sort = get('sort')
  return {
    list: TABS.some((t) => t.id === get('list')) ? get('list')! : DEFAULT_QUERY.list,
    open: get('open') ?? '',
    q: get('q') ?? '',
    category: get('category') ?? '',
    minStars: Number(get('minStars')) || 0,
    sort: sort && sort in SORTS ? (sort as Sort) : DEFAULT_QUERY.sort,
  }
}

export function writeQuery(query: Query): string {
  const params = new URLSearchParams()
  for (const k of Object.keys(PARAMS) as (keyof Query)[]) {
    if (query[k] !== DEFAULT_QUERY[k]) params.set(PARAMS[k], String(query[k]))
  }
  const search = params.toString()
  return search ? `?${search}` : ''
}

/** Every word must appear somewhere in the name, description, category or author. */
export function select(payloads: Entry[], query: Query, mine: string[] = [], counts: Counts = {}): Entry[] {
  const words = query.q.toLowerCase().split(/\s+/).filter(Boolean)
  return payloads
    .filter((p) => inList(p, query.list, mine))
    .filter((p) => !query.category || p.category === query.category)
    .filter((p) => p.crate.stars >= query.minStars)
    .filter((p) => {
      const text = [p.name, p.description, p.category, p.author].join(' ').toLowerCase()
      return words.every((w) => text.includes(w))
    })
    .sort((a, b) => SORTS[sortOf(query)].compare(a, b, counts))
}

/** The repo's front page, where GitHub's own Star button is. */
export const repoUrl = (source: string) => /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+/i.exec(source)?.[0] ?? source

/** The release a download comes from, so its notes always match the listed version. */
export function releaseOf(url: string): { api: string; page: string } | undefined {
  const [, repo, tag] = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/releases\/download\/(.+)\/[^/]+$/i.exec(url) ?? []
  return repo ? { api: `https://api.github.com/repos/${repo}/releases/tags/${tag}`, page: `https://github.com/${repo}/releases/tag/${tag}` } : undefined
}

/** The repo owner's GitHub avatar, the fallback icon most payloads already use. */
export function avatarUrl(source: string): string | undefined {
  const owner = /^https:\/\/github\.com\/([\w.-]+)\//i.exec(source)?.[1]
  return owner && `https://github.com/${owner}.png?size=96`
}
