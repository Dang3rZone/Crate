// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from './App.tsx'
import type { Entry } from './catalog.ts'

const entry = (id: string, list: string, stars: number, icon_key?: string): Entry => ({
  id,
  name: id,
  filename: `${id}.elf`,
  url: `https://github.com/o/${id}/releases/download/v1/${id}.elf`,
  source: `https://github.com/o/${id}`,
  description: `${id} does things`,
  version: 'v1',
  category: 'Tools',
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
  vi.unstubAllGlobals()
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
