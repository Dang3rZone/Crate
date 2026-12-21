import { isRecent, latest } from './latest.ts'
import { hasPage, pagePath } from './pages.ts'
import type { Entry } from './types.ts'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
/** Control characters aren't allowed in XML at all, so one in a description would break the whole feed. */
const xml = (s = '') => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, (c) => ENTITIES[c])

/** New and updated payloads, newest first. An entry's id holds the version, so readers show each update once. */
export function feed(kept: Entry[], site: string, now = new Date()): string {
  const entries = kept
    .map((p) => ({ p, ...latest(p) }))
    .filter((e) => isRecent(e.date))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      ({ p, isNew, date }) => `  <entry>
    <id>${xml(`${site}#${p.id}/${p.version}`)}</id>
    <title>${xml(`${isNew ? 'New: ' : ''}${p.name} ${p.version}`)}</title>
    <updated>${date}T00:00:00Z</updated>
    <link href="${xml(hasPage(p) ? `${site}${pagePath(p)}` : `${site}?p=${encodeURIComponent(p.id)}`)}"/>
    <summary>${xml(p.description)}</summary>
  </entry>
`,
    )
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${site}</id>
  <title>Crate: new and updated PS5 payloads</title>
  <updated>${now.toISOString()}</updated>
  <author><name>Crate</name></author>
  <link href="${site}"/>
  <link rel="self" href="${site}feed.xml"/>
${entries.join('')}</feed>
`
}
