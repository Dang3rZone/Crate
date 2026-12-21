// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { LISTS, SORTS, TABS } from './catalog.ts'
import { ES } from './es.ts'

const at = async (path: string, languages = ['en']) => {
  history.replaceState(null, '', path)
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
  vi.resetModules()
  return import('./i18n.ts')
}
const spanish = () => at('/es/')
afterEach(() => {
  vi.restoreAllMocks()
  vi.resetModules()
  localStorage.clear()
  history.replaceState(null, '', '/')
})

it('has Spanish for every text the store shows', () => {
  // Tests run from the repo root.
  const dir = 'web/'
  const used = readdirSync(dir)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .flatMap((f) => [...readFileSync(dir + f, 'utf8').matchAll(/\bt\(\s*(['"])((?:(?!\1).)*)\1/g)].map((m) => m[2]))
  const data = [...TABS.map((l) => l.label), ...LISTS.map((l) => l.about), ...Object.values(SORTS).map((s) => s.label), 'New', 'Updated']
  // The about text in index.html is marked data-t, and es/index.html has it in Spanish.
  const html = new DOMParser().parseFromString(readFileSync(dir + 'index.html', 'utf8'), 'text/html')
  const about = [...html.querySelectorAll('[data-t]')].map((el) => el.textContent!.replace(/\s+/g, ' ').trim())
  expect(about.length).toBeGreaterThan(5)
  const missing = [...used, ...data, ...about].filter((text) => !(text in ES))
  expect(missing).toEqual([])
  expect(used.length).toBeGreaterThan(50)
})

it('is Spanish at es/ and English at the root, whatever the browser says', async () => {
  const es = await spanish()
  expect(es.LANG).toBe('es')
  expect(es.t('{n} payloads', { n: 3 })).toBe('3 payloads')
  expect(es.t('Needs love')).toBe('Necesita cariño')
  expect(es.t('Not translated')).toBe('Not translated')
  expect(es.HOME).toBe(`${location.origin}/`)

  const en = await at('/', ['es-ES'])
  expect(en.LANG).toBe('en')
  expect(en.t('Needs love')).toBe('Needs love')
  expect(en.HOME).toBe(`${location.origin}/`)
})

it('sends a Spanish browser to es/ once, keeping what was open, unless a language was picked', async () => {
  const en = await at('/?p=haul#edit=0123456789ab.t', ['es-ES', 'en'])
  expect(en.spanishRedirect()).toBe(`${location.origin}/es/?p=haul#edit=0123456789ab.t`)
  en.pickLanguage('en')
  expect(en.spanishRedirect()).toBeUndefined()
  expect((await at('/', ['fr-FR', 'es'])).spanishRedirect()).toBeUndefined()
  expect((await at('/es/', ['es-ES'])).spanishRedirect()).toBeUndefined()
  expect((await at('/es/?p=haul', ['en'])).otherLanguage()).toBe(`${location.origin}/?p=haul`)
})

it('shares the Spanish payload page from the Spanish store', async () => {
  await spanish()
  const { shareUrl } = await import('./PayloadSheet.tsx')
  expect(shareUrl({ id: 'haul' } as Parameters<typeof shareUrl>[0])).toBe(`${location.origin}/es/p/haul/`)
})

it('has the same about text in Spanish at es/', () => {
  const read = (file: string) =>
    [...new DOMParser().parseFromString(readFileSync(file, 'utf8'), 'text/html').querySelectorAll('[data-t]')].map((el) =>
      el.textContent!.replace(/\s+/g, ' ').trim(),
    )
  expect(read('web/es/index.html')).toEqual(read('web/index.html').map((text) => ES[text]))
})

it('shows the store in Spanish', async () => {
  await spanish()
  const { render, screen, cleanup } = await import('@testing-library/react')
  const { App } = await import('./App.tsx')
  vi.stubGlobal('fetch', async () => Response.json({ payloads: [], icons: {} }))
  render(<App />)
  expect(screen.getByRole('tab', { name: 'Necesita cariño' })).toBeTruthy()
  expect(screen.getByRole('searchbox', { name: 'Buscar payloads' })).toBeTruthy()
  cleanup()
  vi.unstubAllGlobals()
})
