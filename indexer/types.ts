export interface Payload {
  id: string
  name: string
  filename: string
  url: string
  source: string
  author?: string
  description: string
  version: string
  category: string
  checksum?: string
  last_update: string
  icon_key?: string
}

export interface Catalog {
  name: string
  icons_url?: string
  payloads: Payload[]
}

export interface Source {
  id: string
  url: string
  /** Trusted sources may host downloads anywhere. Others must link their repo's own releases. */
  trusted?: boolean
  payloads: Payload[]
}

export interface Repo {
  stars: number
  lastCommit: string
}

export interface List {
  id: string
  name: string
  file: string
  minStars: number
  activeDays: number
}

/** Crate's own fields live under `crate`, so a source strips them with one key. */
export type Entry = Payload & { crate: { list: string; stars: number; last_commit: string; essential?: string; first_seen?: string } }
