import type { Catalog, Entry } from './types.ts'

/** A Payload Manager source carries only Payload Manager's fields, so Crate's own go. */
export const source = (name: string, payloads: Entry[], icons_url = 'icons.json'): Catalog => ({
  name,
  icons_url,
  payloads: payloads.map(({ crate, ...p }) => p),
})
