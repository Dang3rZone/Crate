import type { Entry } from '../indexer/types.ts'

export type { Entry }
export interface Catalog {
  payloads: Entry[]
  icons: Record<string, string>
}

export const LISTS = [
  { id: 'curated', label: 'Crate' },
  { id: 'love', label: 'Needs love' },
] as const

async function json<T>(file: string): Promise<T> {
  const res = await fetch(file)
  if (!res.ok) throw new Error(`${file}: ${res.status}`)
  return res.json()
}

export async function loadCatalog(): Promise<Catalog> {
  const [catalog, icons] = await Promise.all([
    json<{ payloads: Entry[] }>('catalog.json'),
    json<{ icons: Record<string, string> }>('icons.json'),
  ])
  return { payloads: catalog.payloads, icons: icons.icons }
}

export const initials = (name: string) =>
  name
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
