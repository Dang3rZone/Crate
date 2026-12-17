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
  checksum: string
  last_update: string
  icon_key?: string
}

export interface Catalog {
  name: string
  icons_url?: string
  payloads: Payload[]
}

export type Entry = Payload & { stars: number }
