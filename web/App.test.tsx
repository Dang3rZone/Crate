// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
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

/** The store fetches its files from its root, so a test serves them by name. */
const local = (url: string) => url.replace(`${location.origin}/`, '')

function serve(payloads: Entry[], ok = true, others: Record<string, unknown> = {}) {
  const files: Record<string, unknown> = { 'catalog.json': { payloads }, 'icons.json': { icons: { k: 'data:image/png;base64,AA' } }, ...others }
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(files[local(url)]), { status: ok ? 200 : 500 })))
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('shows the Crate list first, most stars first', async () => {
  serve([entry('small', 'curated', 60), entry('big', 'curated', 900), entry('fresh', 'love', 5)])
  render(<App />)
  const names = (await screen.findAllByRole('heading', { level: 2 })).map((h) => h.textContent)
  expect(names).toEqual(['big', 'small'])
  expect(screen.getByRole('heading', { level: 1 }).querySelector('img')?.getAttribute('src')).toContain('crate.png')
  expect(screen.getByRole('tab', { name: 'Crate' }).getAttribute('aria-selected')).toBe('true')
})

it('switches to Needs love', async () => {
  serve([entry('big', 'curated', 900), entry('fresh', 'love', 5)])
  render(<App />)
  await screen.findByText('big')
  fireEvent.click(screen.getByRole('tab', { name: 'Needs love' }))
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['fresh'])
})

it('shows the payload icon, then the owner avatar, then initials', async () => {
  serve([entry('with-icon', 'curated', 300, 'k'), entry('avatar', 'curated', 200), { ...entry('no github', 'curated', 100), source: 'https://example.com' }])
  const { container } = render(<App />)
  await screen.findByText('with-icon')
  const srcs = [...container.querySelectorAll('img.icon')].map((i) => i.getAttribute('src'))
  expect(srcs).toEqual(['data:image/png;base64,AA', 'https://github.com/o.png?size=96'])
  expect(container.querySelector('.initials')?.textContent).toBe('NG')
  fireEvent.error(container.querySelectorAll('img.icon')[1])
  expect(container.querySelectorAll('.initials')).toHaveLength(2)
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
  serve([entry('good', 'curated', 900), { ...entry('broken', 'curated', 60), category: undefined as unknown as string }])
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

it('copies the link to the payload page, which shows it in previews', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  fireEvent.click(await screen.findByRole('link', { name: 'haul' }))
  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }))
  expect(writeText).toHaveBeenCalledWith(`${location.origin}/p/haul/`)
  expect(await screen.findByRole('button', { name: 'Link copied' })).toBeTruthy()
})

it('shows a loading crate while the payloads load, and the about text after', async () => {
  document.documentElement.classList.remove('ready')
  const waiting: (() => void)[] = []
  const files: Record<string, unknown> = { 'catalog.json': { payloads: [entry('haul', 'curated', 122)] }, 'icons.json': { icons: {} } }
  vi.stubGlobal('fetch', vi.fn((url: string) => new Promise<Response>((resolve) => waiting.push(() => resolve(Response.json(files[local(url)] ?? {}))))))
  render(<App />)
  const loading = screen.getByRole('status')
  expect(loading.textContent).toBe('Loading payloads…')
  expect(loading.querySelector('.spinner')?.getAttribute('aria-hidden')).toBe('true')
  expect(document.documentElement.classList.contains('ready')).toBe(false)
  for (const go of waiting) go()
  expect(await screen.findByRole('link', { name: 'haul' })).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()
  // index.html shows the about text only then.
  expect(document.documentElement.classList.contains('ready')).toBe(true)
})

it('opens the payload a shared link points to', async () => {
  history.replaceState(null, '', '/?p=haul')
  serve([entry('haul', 'curated', 122), entry('other', 'curated', 60)])
  render(<App />)
  expect(await screen.findByRole('dialog', { name: 'haul' })).toBeTruthy()
})

it('shows every source URL to add to Payload Manager and copies one', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: '+ Add to Payload Manager' }))
  const guide = screen.getByRole('dialog', { name: 'Add Crate to Payload Manager' })
  expect([...guide.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
    expect.stringContaining('Copy a list'),
    expect.stringContaining('shows a QR code'),
    expect.stringContaining('Scan the code with your phone'),
    expect.stringContaining('press Add Source'),
    expect.stringContaining('Get Payloads'),
  ])
  const urls = [...guide.querySelectorAll('input')].map((i) => i.value)
  expect(urls).toEqual([`${location.origin}/essentials.json`, `${location.origin}/payloads.json`, `${location.origin}/love.json`])
  fireEvent.click(screen.getAllByRole('button', { name: 'Copy' })[1])
  expect(writeText).toHaveBeenCalledWith(`${location.origin}/payloads.json`)
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('lists the essentials on their own tab, each with the reason it was picked', async () => {
  const pick = { ...entry('haul', 'curated', 122), crate: { list: 'curated', stars: 122, last_commit: '2026-12-01', essential: 'Made by Dang3rZone.' } }
  serve([pick, entry('other', 'curated', 900), entry('fresh', 'love', 5)])
  render(<App />)
  await screen.findByText('other')
  expect(screen.getByRole('tab', { name: 'Crate' }).getAttribute('aria-selected')).toBe('true')
  fireEvent.click(screen.getByRole('tab', { name: 'Essentials' }))
  expect(names()).toEqual(['haul'])
  fireEvent.click(screen.getByRole('link', { name: 'haul' }))
  expect(screen.getByRole('dialog', { name: 'haul' }).textContent).toContain('picked by Dang3rZone: Made by Dang3rZone.')
})

it('opens What\'s new from a shared link, says what happened to each payload and links the feed', async () => {
  history.replaceState(null, '', '/?list=news')
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
  const fresh = entry('fresh', 'love', 5)
  serve([
    { ...entry('updated', 'curated', 900), last_update: daysAgo(2) },
    { ...fresh, last_update: daysAgo(90), crate: { ...fresh.crate, first_seen: daysAgo(1) } },
    { ...entry('quiet', 'curated', 900), last_update: daysAgo(90) },
  ])
  render(<App />)
  expect(await screen.findByText(`New ${daysAgo(1)}`)).toBeTruthy()
  expect(screen.getByText(`Updated ${daysAgo(2)}`)).toBeTruthy()
  expect(names()).toEqual(['fresh', 'updated'])
  expect(screen.getByRole('tab', { name: "What's new" }).getAttribute('aria-selected')).toBe('true')
  expect(location.search).toBe('?list=news')
  expect(screen.getByRole('link', { name: 'Follow in a feed reader' }).getAttribute('href')).toBe(`${location.origin}/feed.xml`)
  fireEvent.click(screen.getByRole('tab', { name: 'Crate' }))
  expect(screen.queryByRole('link', { name: 'Follow in a feed reader' })).toBeNull()
})

it('shows what changed in the listed version, as plain text', async () => {
  history.replaceState(null, '', '/?p=haul')
  serve([entry('haul', 'curated', 122)], true, {
    'https://api.github.com/repos/o/haul/releases/tags/v1': { body_text: 'Faster moves\n<b>No HTML</b>' },
  })
  render(<App />)
  const notes = await screen.findByText(/Faster moves/)
  expect(notes.textContent).toBe('Faster moves\n<b>No HTML</b>')
  expect(screen.getByRole('heading', { name: 'What changed in v1' })).toBeTruthy()
})

it('still links to the release when its notes fail to load', async () => {
  history.replaceState(null, '', '/?p=haul')
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  expect(await screen.findByText('No release notes to show here.')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'See the release on GitHub' }).getAttribute('href')).toBe('https://github.com/o/haul/releases/tag/v1')
})

it('gives each tab its own icon, kept out of its name', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  await screen.findByText('haul')
  const tabs = screen.getAllByRole('tab')
  expect(tabs.map((t) => t.textContent)).toEqual(['Essentials', 'Crate', 'Needs love', "What's new", 'My list'])
  expect(new Set(tabs.map((t) => t.querySelector('svg[aria-hidden="true"] path')?.getAttribute('d'))).size).toBe(5)
})

it('keeps the payloads you pick on their own tab', async () => {
  serve([entry('haul', 'curated', 122), entry('fresh', 'love', 5), entry('other', 'curated', 60)])
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Add to my list: haul' }))
  fireEvent.click(screen.getByRole('tab', { name: 'Needs love' }))
  fireEvent.click(screen.getByRole('link', { name: 'fresh' }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add to my list: fresh' }))
  fireEvent.keyDown(window, { key: 'Escape' })
  fireEvent.click(screen.getByRole('tab', { name: 'My list' }))
  expect(names()).toEqual(['haul', 'fresh'])

  fireEvent.click(screen.getByRole('button', { name: 'Remove from my list: haul' }))
  fireEvent.click(screen.getByRole('button', { name: 'Remove from my list: fresh' }))
  expect(names()).toEqual([])
  expect(screen.getByText(/Nothing here yet/)).toBeTruthy()
})

it('offers a saved list in the guide and on its tab', async () => {
  localStorage.setItem('crate-list', JSON.stringify({ code: '0123456789ab', token: 't', ids: ['haul'], changed: Date.now() }))
  history.replaceState(null, '', '/?list=mine')
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  await screen.findByText('haul')
  const url = 'https://crate.dang3rzone.workers.dev/0123456789ab.json'
  expect((screen.getByLabelText(/^My list ·/) as HTMLInputElement).value).toBe(url)
  expect((screen.getByLabelText(/^Private edit link/) as HTMLInputElement).value).toBe(`${location.origin}/#edit=0123456789ab.t`)
  fireEvent.click(screen.getByRole('button', { name: '+ Add to Payload Manager' }))
  expect(screen.getByRole('dialog').querySelector('input')?.value).toBe(url)
})

it('moves between tabs with the arrow keys, with only the open tab in the Tab order', async () => {
  serve([entry('big', 'curated', 900), entry('fresh', 'love', 5)])
  render(<App />)
  await screen.findByText('big')
  const tabs = screen.getAllByRole('tab')
  expect(tabs.filter((t) => t.tabIndex === 0)).toEqual([screen.getByRole('tab', { name: 'Crate' })])
  fireEvent.keyDown(screen.getByRole('tab', { name: 'Crate' }), { key: 'ArrowRight' })
  const love = screen.getByRole('tab', { name: 'Needs love' })
  expect(love.getAttribute('aria-selected')).toBe('true')
  expect(document.activeElement).toBe(love)
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['fresh'])
  fireEvent.keyDown(love, { key: 'End' })
  expect(document.activeElement).toBe(tabs[tabs.length - 1])
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' })
  expect(document.activeElement).toBe(tabs[0])
})

it('keeps Tab inside an open payload', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  fireEvent.click(await screen.findByRole('link', { name: 'haul' }))
  const close = screen.getByRole('button', { name: 'Close' })
  fireEvent.keyDown(window, { key: 'Tab', shiftKey: true })
  const last = document.activeElement!
  expect(screen.getByRole('dialog').contains(last)).toBe(true)
  expect(last).not.toBe(close)
  fireEvent.keyDown(window, { key: 'Tab' })
  expect(document.activeElement).toBe(close)
})

it('reads a card\'s stars as a number of stars', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  const card = (await screen.findByRole('link', { name: 'haul' })).closest('article')!
  expect(card.querySelector('.meta span')?.textContent).toBe('GitHub ★ 122 stars')
  expect(within(card).getByText('★', { exact: false }).getAttribute('aria-hidden')).toBe('true')
})

it('stars a payload on Crate, remembers it in this browser and sorts by Crate stars', async () => {
  const sent: string[] = []
  const counts: Record<string, number> = { big: 1 }
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const files: Record<string, unknown> = { 'catalog.json': { payloads: [entry('big', 'curated', 900), entry('small', 'curated', 60)] }, 'icons.json': { icons: {} } }
    if (local(url) in files) return Response.json(files[local(url)])
    if (url.endsWith('/stars')) return Response.json(counts)
    sent.push(`${init?.method} ${url.split('/').pop()}`)
    counts.small = (counts.small ?? 0) + (init?.method === 'PUT' ? 1 : -1)
    return Response.json({ n: counts.small })
  })
  render(<App />)
  const star = await screen.findByRole('button', { name: 'Star on Crate: small, 0 stars' })
  await act(async () => fireEvent.click(star))
  expect(sent).toEqual(['PUT small'])
  expect(screen.getByRole('button', { name: 'Star on Crate: small, 1 stars' }).getAttribute('aria-pressed')).toBe('true')
  expect(JSON.parse(localStorage.getItem('crate-stars')!)).toEqual(['small'])

  counts.small = 5
  fireEvent.change(screen.getByRole('combobox', { name: 'Sort by' }), { target: { value: 'crate' } })
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Star on Crate: small, 1 stars' })))
  expect(sent).toEqual(['PUT small', 'DELETE small'])
  expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['small', 'big'])
  expect(JSON.parse(localStorage.getItem('crate-stars')!)).toEqual([])
})

it('links to the payload request form from the header, the footer and an empty search', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  await screen.findByText('haul')
  const form = 'https://github.com/Dang3rZone/Crate/issues/new?template=payload.yml'
  expect(screen.getByRole('link', { name: 'Suggest a payload' }).getAttribute('href')).toBe(form)
  expect(screen.getByRole('link', { name: 'Suggest it on GitHub' }).getAttribute('href')).toBe(form)
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'nothing like this' } })
  expect(screen.getAllByRole('link', { name: 'Suggest a payload' })).toHaveLength(2)
})

it('asks for a star on Crate itself under the logo', async () => {
  serve([entry('haul', 'curated', 122)])
  render(<App />)
  const link = await screen.findByRole('link', { name: /Did Crate help you\?.*Star it on GitHub/ })
  expect(link.getAttribute('href')).toBe('https://github.com/Dang3rZone/Crate')
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Crateby Dang3rZone')
})
