// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App.tsx'
import type { Entry } from './catalog.ts'

const entry = (id: string, list: string, stars: number, icon_key?: string, category = 'Tools'): Entry => ({
  id,
  name: id,
  filename: `${id}.elf`,
  url: `https://github.com/o/${id}/releases/download/v1/${id}.elf`,
  source: `https://github.com/o/${id}`,
  description: `${id} does things`,
  version: 'v1',
  category,
  last_update: '2026-12-01',
  ...(icon_key && { icon_key }),
  crate: { list, stars, last_commit: '2026-12-01' },
})

function serve(payloads: Entry[], ok = true) {
  const files: Record<string, unknown> = { 'catalog.json': { payloads }, 'icons.json': { icons: { k: 'data:image/png;base64,AA' } } }
  vi.stubGlobal('fetch', vi.fn(async (file: string) => new Response(JSON.stringify(files[file]), { status: ok ? 200 : 500 })))
}

afterEach(() => {
  cleanup()
  history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('shows the Crate list first, most stars first', async () => {
  serve([entry('small', 'curated', 60), entry('big', 'curated', 900), entry('fresh', 'love', 5)])
  render(<App />)
  const names = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
  expect(names).toEqual(['big', 'small'])
  expect(screen.getByRole('tab', { name: 'Crate' }).getAttribute('aria-selected')).toBe('true')
})

it('switches to Needs love', async () => {
  serve([entry('big', 'curated', 900), entry('fresh', 'love', 5)])
  render(<App />)
  await screen.findByText('big')
  fireEvent.click(screen.getByRole('tab', { name: 'Needs love' }))
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['fresh'])
})

it('shows the icon when there is one and initials when there is not', async () => {
  serve([entry('with-icon', 'curated', 100, 'k'), entry('no icon', 'curated', 50)])
  const { container } = render(<App />)
  await screen.findByText('with-icon')
  expect(container.querySelector('img.icon')?.getAttribute('src')).toBe('data:image/png;base64,AA')
  expect(container.querySelector('.initials')?.textContent).toBe('NI')
})

it('says so when the catalog fails to load', async () => {
  serve([], false)
  render(<App />)
  expect(await screen.findByRole('alert')).toBeTruthy()
})

const names = () => screen.queryAllByRole('heading', { level: 2 }).map((h) => h.textContent)

it('narrows the list as you type and keeps the search in the URL', async () => {
  serve([entry('ftpsrv', 'curated', 300, undefined, 'Networking'), entry('haul', 'curated', 122)])
  render(<App />)
  await screen.findByText('ftpsrv')
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search payloads' }), { target: { value: 'FTP' } })
  expect(names()).toEqual(['ftpsrv'])
  expect(location.search).toBe('?q=FTP')
})

it('opens with the filters and sort from the URL', async () => {
  history.replaceState(null, '', '/?cat=Tools&sort=name')
  serve([entry('zeta', 'curated', 900), entry('alpha', 'curated', 60), entry('ftpsrv', 'curated', 300, undefined, 'Networking')])
  render(<App />)
  await screen.findByText('alpha')
  expect(names()).toEqual(['alpha', 'zeta'])
  expect(screen.getByRole('button', { name: 'Tools' }).getAttribute('aria-pressed')).toBe('true')
})

it('offers to clear filters when nothing matches', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  await screen.findByText('haul')
  fireEvent.change(screen.getByRole('combobox', { name: 'Minimum stars' }), { target: { value: '500' } })
  expect(names()).toEqual([])
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(names()).toEqual(['haul'])
  expect(location.search).toBe('')
})

it('stamps each card with its list', async () => {
  serve([entry('big', 'curated', 900), entry('fresh', 'love', 5)])
  const { container } = render(<App />)
  await screen.findByText('big')
  expect(container.querySelector('.stamp')?.textContent).toBe('Crate')
  fireEvent.click(screen.getByRole('tab', { name: 'Needs love' }))
  expect(container.querySelector('.stamp')?.className).toContain('stamp-love')
})

it('keeps the store up when one payload is broken', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  serve([entry('good', 'curated', 900), { ...entry('broken', 'curated', 60), name: undefined as unknown as string }])
  render(<App />)
  expect(await screen.findByText('good')).toBeTruthy()
  expect(names()).toEqual(['good'])
})

it('opens a payload from its name, with a link to star it, and closes on Escape', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  fireEvent.click(await screen.findByRole('link', { name: 'haul' }))
  const sheet = screen.getByRole('dialog', { name: 'haul' })
  expect(sheet.textContent).toContain('haul does things')
  expect(screen.getByRole('link', { name: '★ Star on GitHub' }).getAttribute('href')).toBe('https://github.com/o/haul')
  expect(location.search).toBe('?p=haul')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }))
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(location.search).toBe('')
})

it('opens the payload a shared link points to', async () => {
  history.replaceState(null, '', '/?p=haul')
  serve([entry('haul', 'curated', 122), entry('other', 'curated', 60)])
  render(<App />)
  expect(await screen.findByRole('dialog', { name: 'haul' })).toBeTruthy()
})
