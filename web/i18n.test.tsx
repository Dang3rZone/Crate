// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { LISTS, SORTS, TABS } from './catalog.ts'
import { ES } from './es.ts'

const spanish = async () => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['es-ES', 'en'])
  vi.resetModules()
  return import('./i18n.ts')
}
afterEach(() => {
  vi.restoreAllMocks()
  vi.resetModules()
})

it('has Spanish for every text the store shows', () => {
  // Tests run from the repo root.
  const dir = 'web/'
  const used = readdirSync(dir)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .flatMap((f) => [...readFileSync(dir + f, 'utf8').matchAll(/\bt\(\s*(['"])((?:(?!\1).)*)\1/g)].map((m) => m[2]))
  const data = [...TABS.map((l) => l.label), ...LISTS.map((l) => l.about), ...Object.values(SORTS).map((s) => s.label), 'New', 'Updated']
  // The about text in index.html is marked data-t and translated in main.tsx.
  const html = new DOMParser().parseFromString(readFileSync(dir + 'index.html', 'utf8'), 'text/html')
  const about = [...html.querySelectorAll('[data-t]')].map((el) => el.textContent!.replace(/\s+/g, ' ').trim())
  expect(about.length).toBeGreaterThan(5)
  const missing = [...used, ...data, ...about].filter((text) => !(text in ES))
  expect(missing).toEqual([])
  expect(used.length).toBeGreaterThan(50)
})

it('follows the browser: Spanish for any Spanish locale, English otherwise', async () => {
  const { t, LANG } = await spanish()
  expect(LANG).toBe('es')
  expect(t('{n} payloads', { n: 3 })).toBe('3 payloads')
  expect(t('Needs love')).toBe('Necesita cariño')
  expect(t('Not translated')).toBe('Not translated')

  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR', 'es'])
  vi.resetModules()
  const en = await import('./i18n.ts')
  expect(en.LANG).toBe('en')
  expect(en.t('Needs love')).toBe('Needs love')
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
