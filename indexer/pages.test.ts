// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { hasPage, page, sitemap } from './pages.ts'
import type { Entry, List } from './types.ts'

const SITE = 'https://example.com/Crate/'
const LISTS: List[] = [
  { id: 'curated', name: 'Crate', file: 'payloads.json', minStars: 50, activeDays: Infinity },
  { id: 'love', name: 'Crate: needs love', file: 'love.json', minStars: 0, activeDays: 90 },
]
const entry = (id: string, p: Partial<Entry> = {}) =>
  ({
    id,
    name: id,
    version: 'v1',
    description: `What ${id} does`,
    category: 'Network',
    filename: `${id}.elf`,
    source: `https://github.com/dev/${id}`,
    last_update: '2026-12-01',
    crate: { list: 'curated', stars: 100, last_commit: '2026-12-01', first_seen: '2026-10-30' },
    ...p,
  }) as Entry

const parse = (s: string) => new DOMParser().parseFromString(s, 'text/html')

it('gives each payload its own title, description, canonical URL and source to add', () => {
  const doc = parse(page(entry('ftpsrv', { name: 'FTP Server', version: '1.4', crate: { list: 'love', stars: 9, last_commit: '' } }), [], LISTS, SITE))
  expect(doc.title).toBe('FTP Server PS5 payload 1.4 | Crate')
  expect(doc.querySelector('meta[name=description]')?.getAttribute('content')).toBe(
    'What ftpsrv does. Network payload for jailbroken PS5, version 1.4. Install it with Payload Manager.',
  )
  expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(`${SITE}p/ftpsrv/`)
  expect(doc.querySelector('h1')?.textContent).toBe('FTP Server')
  expect(doc.querySelector('code')?.textContent).toBe(`${SITE}love.json`)
  expect(doc.querySelector('a.button')?.getAttribute('href')).toBe(`${SITE}?p=ftpsrv`)
})

it('keeps text from the sources as text, in the page and in its structured data', () => {
  const evil = 'Bad </script><script>alert(1)</script> & "quotes"'
  const doc = parse(page(entry('evil', { name: evil, description: evil, author: evil }), [], LISTS, SITE))
  expect(doc.querySelectorAll('script')).toHaveLength(1)
  expect(doc.querySelector('h1')?.textContent).toBe(evil)
  const [app] = JSON.parse(doc.querySelector('script')!.textContent!)
  expect(app).toMatchObject({ '@type': 'SoftwareApplication', name: evil, author: { name: evil }, sameAs: 'https://github.com/dev/evil' })
})

it('links the best starred payloads of the same category, never itself', () => {
  const self = entry('a')
  const all = [self, entry('b', { crate: { list: 'curated', stars: 5, last_commit: '' } }), entry('c', { crate: { list: 'curated', stars: 500, last_commit: '' } }), entry('d', { category: 'Games' })]
  const links = [...parse(page(self, all, LISTS, SITE)).querySelectorAll('.more a')].map((a) => a.getAttribute('href'))
  expect(links).toEqual(['../c/', '../b/'])
})

it('only makes pages for ids that are safe folder names', () => {
  expect(['etaHEN', 'kstuff-ng', 'ps5_debug.v2'].every((id) => hasPage(entry(id)))).toBe(true)
  expect(['../x', 'a/b', '.hidden', '', 'a b'].some((id) => hasPage(entry(id)))).toBe(false)
})

it('lists the store and every payload page with its last change', () => {
  const xml = sitemap([entry('old'), entry('new', { crate: { list: 'curated', stars: 1, last_commit: '', first_seen: '2026-12-20' } }), entry('../x')], SITE)
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  expect(doc.querySelector('parsererror')).toBeNull()
  const urls = [...doc.querySelectorAll('url')].map((u) => [u.querySelector('loc')?.textContent, u.querySelector('lastmod')?.textContent])
  expect(urls).toEqual([
    [SITE, '2026-12-20'],
    [`${SITE}p/old/`, '2026-12-01'],
    [`${SITE}p/new/`, '2026-12-20'],
    [`${SITE}es/`, '2026-12-20'],
    [`${SITE}es/p/old/`, '2026-12-01'],
    [`${SITE}es/p/new/`, '2026-12-20'],
  ])
})

it('makes a Spanish page at es/p/<id>/ that points to the English one and back', () => {
  const p = entry('ftpsrv', { name: 'FTP Server', version: '1.4' })
  const es = parse(page(p, [p, entry('other')], LISTS, SITE, 'es'))
  const en = parse(page(p, [p], LISTS, SITE))
  expect(es.documentElement.lang).toBe('es')
  expect(es.title).toBe('FTP Server: payload para PS5 1.4 | Crate')
  expect(es.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(`${SITE}es/p/ftpsrv/`)
  const alternates = (doc: Document) => [...doc.querySelectorAll('link[hreflang]')].map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')])
  const both = [
    ['en', `${SITE}p/ftpsrv/`],
    ['es', `${SITE}es/p/ftpsrv/`],
    ['x-default', `${SITE}p/ftpsrv/`],
  ]
  expect(alternates(es)).toEqual(both)
  expect(alternates(en)).toEqual(both)
  expect(es.querySelector('a.button')?.getAttribute('href')).toBe(`${SITE}es/?p=ftpsrv`)
  expect(es.querySelector('a.lang')?.getAttribute('href')).toBe(`${SITE}p/ftpsrv/`)
  expect(en.querySelector('a.lang')?.getAttribute('href')).toBe(`${SITE}es/p/ftpsrv/`)
  expect(es.querySelector('h2')?.textContent).toBe('Cómo instalar FTP Server en tu PS5')
  expect(es.querySelector('img')?.getAttribute('src')).toBe('../../../p/_static/crate.webp')
  // The source to add is the same file in both languages.
  expect(es.querySelector('code')?.textContent).toBe(`${SITE}payloads.json`)
})
