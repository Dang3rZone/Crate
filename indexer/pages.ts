import { latest } from './latest.ts'
import { ES } from '../web/es.ts'
import type { Entry, List } from './types.ts'

/**
 * One plain HTML page per payload, so search engines and link previews see its name and description
 * without running the store's JavaScript. The store stays the place to browse: every page links into it.
 */

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const html = (s = '') => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"']/g, (c) => ENTITIES[c])
/** JSON inside a script tag: a "</script>" in a description must not end the tag. */
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')

/** Ids become folder names, so only plain ones get a page. */
export const hasPage = (p: Entry) => /^[a-z0-9][a-z0-9._-]*$/i.test(p.id) && !p.id.includes('..')
export type Lang = 'en' | 'es'
export const LANGS: Lang[] = ['en', 'es']
/** English pages at p/<id>/, Spanish ones at es/p/<id>/, next to the Spanish store. */
export const pagePath = (p: Entry, lang: Lang = 'en') => `${lang === 'es' ? 'es/' : ''}p/${p.id}/`
const storePath = (lang: Lang) => (lang === 'es' ? 'es/' : '')

const repoUrl = (source: string) => /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+/i.exec(source)?.[0] ?? source
/** The last date anything happened to a payload, for the sitemap. */
const lastmod = (p: Entry) => [p.last_update, p.crate.first_seen ?? ''].sort().at(-1)!
/** Cut at a word so search results don't end mid-word. */
function clip(s: string, max: number): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2))}…`
}

/** Logo and fonts the pages share, copied next to them so a page works opened from disk too. The CSS reaches them from p/<id>/. */
export const ASSETS = 'p/_static/'
export const ASSET_FILES: [from: string, to: string][] = [
  ['web/crate.png', 'crate.png'],
  ['node_modules/@fontsource/oswald/files/oswald-latin-600-normal.woff2', 'oswald-600.woff2'],
  ['node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2', 'plex-mono-400.woff2'],
  ['node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2', 'plex-mono-600.woff2'],
]
/** From a page to the shared assets. */
const assets = (lang: Lang) => (lang === 'es' ? '../../../p/_static/' : '../_static/')

const style = (A: string) => `
@font-face { font-family: 'Oswald'; font-weight: 600; font-display: swap; src: url(${A}oswald-600.woff2) format('woff2'); }
@font-face { font-family: 'IBM Plex Mono'; font-weight: 400; font-display: swap; src: url(${A}plex-mono-400.woff2) format('woff2'); }
@font-face { font-family: 'IBM Plex Mono'; font-weight: 600; font-display: swap; src: url(${A}plex-mono-600.woff2) format('woff2'); }
:root { --kraft: #e4d6b7; --paper: #fbf6e9; --ink: #1c1a17; --muted: #5b544a; --copper: #9a4f12; --copper-text: #8f4911; --head: 'Oswald', 'Arial Narrow', sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--kraft); color: var(--ink); font: 1rem/1.6 'IBM Plex Mono', ui-monospace, monospace; }
main { max-width: 1200px; margin: 0 auto; padding: 24px 16px 48px; }
a { color: var(--copper-text); }
:focus-visible { outline: 3px solid var(--copper); outline-offset: 2px; }
header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 2px solid var(--ink); }
header a { display: inline-flex; align-items: center; gap: 14px; color: var(--ink); text-decoration: none; }
header img { width: 56px; height: 56px; border: 2px solid var(--ink); border-radius: 2px; }
header strong { display: block; font: 600 2rem/1 var(--head); letter-spacing: 0.04em; text-transform: uppercase; }
header a.lang { color: var(--copper-text); text-decoration: underline; }
header small { display: block; margin-top: 4px; color: var(--muted); font-size: 0.8rem; }
article { margin-top: 24px; padding: 24px; background: var(--paper); border: 2px solid var(--ink); }
h1 { margin: 0 0 8px; font: 600 clamp(2rem, 5vw, 3rem)/1.1 var(--head); overflow-wrap: anywhere; }
h2 { margin: 32px 0 8px; font: 600 1.4rem/1.2 var(--head); }
.kicker { margin: 0 0 4px; color: var(--muted); font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.06em; }
.lead { font-size: 1.1rem; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 0; }
dt { color: var(--muted); }
dd { margin: 0; overflow-wrap: anywhere; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
.button { display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border: 2px solid var(--ink); border-radius: 2px; background: var(--copper); color: #fff; font-weight: 600; text-decoration: none; }
.button.plain { background: var(--paper); color: var(--ink); }
code { overflow-wrap: anywhere; font-weight: 600; }
li { margin-bottom: 6px; }
aside { margin-top: 16px; padding: 16px; border: 2px dashed var(--ink); }
footer { margin-top: 24px; color: var(--muted); font-size: 0.85rem; }
@media (min-width: 900px) {
  article { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 0 40px; padding: 32px; }
  .intro, .install, .more { grid-column: 1; }
  aside { grid-column: 2; grid-row: 1 / span 3; align-self: start; position: sticky; top: 16px; margin-top: 0; }
}
`

const step = (text: string, lang: Lang) => (lang === 'es' ? ES[text] : text)

/** The page's own words in each language. Payload descriptions stay as their authors wrote them. */
const WORDS = {
  en: {
    tagline: 'The PS5 payload store',
    title: (p: Entry) => `${p.name} PS5 payload ${p.version} | Crate`,
    ogTitle: (p: Entry) => `${p.name} ${p.version}, a PS5 payload on Crate`,
    about: (p: Entry) => `${p.category} payload for jailbroken PS5, version ${p.version}. Install it with Payload Manager.`,
    kicker: 'PS5 payload',
    rows: ['Version', 'Updated', 'Category', 'Author', 'GitHub stars', 'File'],
    open: 'Open in Crate',
    source: 'Source on GitHub',
    install: (name: string) => `How to install ${name} on your PS5`,
    copy: 'Copy this Crate source:',
    last: (name: string) => `Back on the PS5, find ${name} in Get Payloads and install it. Payload Manager keeps it updated.`,
    own: ['Want only the payloads you pick? Make your own list in ', 'the Crate store', '.'],
    more: (category: string) => `More ${category} payloads`,
    footer: (date: string, name: string) =>
      `Updated ${date}. Crate lists payloads the community trusts and never hosts files: Payload Manager downloads ${name} from its author's own release.`,
    other: { lang: 'es', name: 'Español' },
  },
  es: {
    tagline: 'La tienda de payloads para PS5',
    title: (p: Entry) => `${p.name}: payload para PS5 ${p.version} | Crate`,
    ogTitle: (p: Entry) => `${p.name} ${p.version}, un payload para PS5 en Crate`,
    about: (p: Entry) => `Payload de ${p.category} para PS5 con jailbreak, versión ${p.version}. Instálalo con Payload Manager.`,
    kicker: 'Payload para PS5',
    rows: ['Versión', 'Actualizado', 'Categoría', 'Autor', 'Estrellas en GitHub', 'Archivo'],
    open: 'Abrir en Crate',
    source: 'Código en GitHub',
    install: (name: string) => `Cómo instalar ${name} en tu PS5`,
    copy: 'Copia esta fuente de Crate:',
    last: (name: string) => `De vuelta en la PS5, busca ${name} en Get Payloads e instálalo. Payload Manager lo mantiene al día.`,
    own: ['¿Quieres solo los payloads que elijas? Haz tu propia lista en ', 'la tienda Crate', '.'],
    more: (category: string) => `Más payloads de ${category}`,
    footer: (date: string, name: string) =>
      `Actualizado el ${date}. Crate lista payloads en los que confía la comunidad y nunca aloja archivos: Payload Manager descarga ${name} de la release de su autor.`,
    other: { lang: 'en', name: 'English' },
  },
} as const

/** The page for one payload, with up to six others from its category to explore next. */
export function page(p: Entry, all: Entry[], lists: List[], site: string, lang: Lang = 'en'): string {
  const w = WORDS[lang]
  const A = assets(lang)
  const url = `${site}${pagePath(p, lang)}`
  const store = `${site}${storePath(lang)}`
  const list = lists.find((l) => l.id === p.crate.list)
  const sourceUrl = `${site}${list?.file ?? 'payloads.json'}`
  const updated = latest(p).date
  const description = clip(`${p.description.replace(/\s+/g, ' ').trim().replace(/[.\s]*$/, '.')} ${w.about(p)}`, 160)
  const related = all
    .filter((o) => o !== p && o.category === p.category && hasPage(o))
    .sort((a, b) => b.crate.stars - a.crate.stars)
    .slice(0, 6)
  const values = [p.version, p.last_update, p.category, p.author, String(p.crate.stars), p.filename]
  const rows = w.rows.map((label, i) => [label, values[i]] as const).filter(([, v]) => v)
  const data = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: p.name,
      description: p.description,
      softwareVersion: p.version,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'PlayStation 5',
      dateModified: p.last_update,
      inLanguage: lang,
      ...(p.author && { author: { '@type': 'Person', name: p.author } }),
      url,
      sameAs: repoUrl(p.source),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Crate', item: store },
        { '@type': 'ListItem', position: 2, name: p.name, item: url },
      ],
    },
  ]

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(w.title(p))}</title>
<meta name="description" content="${html(description)}">
<link rel="canonical" href="${html(url)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${html(site + pagePath(p, l))}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${html(site + pagePath(p))}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Crate">
<meta property="og:locale" content="${lang === 'es' ? 'es_ES' : 'en_US'}">
<meta property="og:title" content="${html(w.ogTitle(p))}">
<meta property="og:description" content="${html(description)}">
<meta property="og:url" content="${html(url)}">
<meta property="og:image" content="${site}crate-logo.png">
<meta name="twitter:card" content="summary">
<link rel="icon" type="image/png" href="${A}crate.png">
<link rel="alternate" type="application/atom+xml" title="New and updated payloads" href="${site}feed.xml">
<script type="application/ld+json">${jsonLd(data)}</script>
<style>${style(A)}</style>
</head>
<body>
<main>
<header><a href="${store}"><img src="${A}crate.png" alt="" width="56" height="56"><span><strong>Crate</strong><small>${w.tagline}</small></span></a>
<a class="lang" href="${html(site + pagePath(p, w.other.lang))}" hreflang="${w.other.lang}" lang="${w.other.lang}">${w.other.name}</a></header>
<article>
<div class="intro">
<p class="kicker">${html(p.category)} · ${w.kicker}</p>
<h1>${html(p.name)}</h1>
<p class="lead">${html(p.description)}</p>
</div>
<aside>
<dl>
${rows.map(([k, v]) => `<dt>${k}</dt><dd>${html(v)}</dd>`).join('\n')}
</dl>
<div class="actions">
<a class="button" href="${store}?p=${encodeURIComponent(p.id)}">${w.open}</a>
<a class="button plain" href="${html(repoUrl(p.source))}" rel="noopener">${w.source}</a>
</div>
</aside>
<div class="install">
<h2>${html(w.install(p.name))}</h2>
<ol>
<li>${w.copy} <code>${html(sourceUrl)}</code></li>
<li>${html(step('On the PS5, open Payload Manager and go to Settings, Manage Sources. It shows a QR code and an address.', lang))}</li>
<li>${html(step("Scan the code with your phone, or type the address in your PC's browser. Payload Manager opens there.", lang))}</li>
<li>${html(step('On that page, go to Settings, Manage Sources, press Add Source, paste the URL and press Add.', lang))}</li>
<li>${html(w.last(p.name))}</li>
</ol>
<p>${w.own[0]}<a href="${store}">${w.own[1]}</a>${w.own[2]}</p>
</div>
${
  related.length
    ? `<div class="more">
<h2>${html(w.more(p.category))}</h2>
<ul>
${related.map((o) => `<li><a href="../${html(o.id)}/">${html(o.name)}</a>: ${html(clip(o.description, 90))}</li>`).join('\n')}
</ul>
</div>`
    : ''
}
</article>
<footer>${html(w.footer(updated, p.name))}</footer>
</main>
</body>
</html>
`
}

/** Every page in one sitemap, in both languages, so search engines find payloads the store only shows through JavaScript. */
export function sitemap(kept: Entry[], site: string): string {
  const withPage = kept.filter(hasPage)
  const newest = withPage.map(lastmod).sort().at(-1)
  const urls = LANGS.flatMap((lang) => [
    { loc: `${site}${storePath(lang)}`, lastmod: newest },
    ...withPage.map((p) => ({ loc: `${site}${pagePath(p, lang)}`, lastmod: lastmod(p) })),
  ])
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${html(u.loc)}</loc>${u.lastmod ? `<lastmod>${html(u.lastmod)}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`
}
