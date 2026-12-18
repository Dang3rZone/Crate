import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { findListed, readCommunity, resolve } from './community.ts'

const NOW = Date.parse('2026-12-18')
const ENTRY = { repo: 'dev/tool', file: 'tool_v*.elf', name: 'Tool', category: 'Homebrew', description: 'Does a thing.' }
const REPO = { created_at: '2026-01-01T00:00:00Z', html_url: 'https://github.com/dev/tool', owner: { login: 'dev' } }
const asset = (name: string) => ({
  name,
  browser_download_url: `https://github.com/dev/tool/releases/download/v1.2/${name}`,
  digest: `sha256:${'a'.repeat(64)}`,
})
const RELEASE = { tag_name: 'v1.2', published_at: '2026-12-01T10:00:00Z', assets: [asset('tool_v1.2.elf'), asset('source.zip')] }

/** Answers like GitHub for one repo. A missing repo or release is a 404. */
const github = (repo?: object, release?: object) =>
  vi.stubGlobal('fetch', async (url: string) => {
    const body = url.endsWith('/releases/latest') ? release : repo
    return body ? Response.json(body) : new Response('', { status: 404 })
  })
const run = (entry: object = ENTRY, file = 'tool.json') => resolve(file, JSON.stringify(entry), 'token', NOW)

afterEach(() => vi.unstubAllGlobals())

it('fills in version, download, date and checksum from the latest release', async () => {
  github(REPO, RELEASE)
  expect(await run()).toEqual({
    id: 'tool',
    name: 'Tool',
    filename: 'tool_v1.2.elf',
    url: 'https://github.com/dev/tool/releases/download/v1.2/tool_v1.2.elf',
    source: 'https://github.com/dev/tool',
    author: 'dev',
    description: 'Does a thing.',
    version: 'v1.2',
    category: 'Homebrew',
    checksum: 'a'.repeat(64),
    last_update: '2026-12-01T10:00:00Z',
  })
})

it('says what is wrong with an entry', async () => {
  github(REPO, RELEASE)
  await expect(run(ENTRY, 'My Tool.json')).rejects.toThrow('file name')
  await expect(run({ ...ENTRY, name: ' ', file: undefined })).rejects.toThrow('missing file, name')
  await expect(run({ ...ENTRY, repo: 'https://github.com/dev/tool' })).rejects.toThrow('owner/repo')
  await expect(run({ ...ENTRY, file: '*' })).rejects.toThrow('matches 2 files')
  await expect(run({ ...ENTRY, file: 'tool.elf' })).rejects.toThrow('matches 0 files')
  github({ ...REPO, created_at: '2026-12-03T00:00:00Z' }, RELEASE)
  await expect(run()).rejects.toThrow('15 days old')
  github(REPO)
  await expect(run()).rejects.toThrow('no full release')
  github()
  await expect(run()).rejects.toThrow('repo not found')
})

it('finds a new entry that is already in the store, by id or by file', async () => {
  github(REPO, RELEASE)
  const tool = await run()
  const other = { ...tool, id: 'other', checksum: 'b'.repeat(64) }
  expect(findListed(tool, [other])).toBeUndefined()
  expect(findListed(tool, [other, { ...other, id: 'tool' }])?.id).toBe('tool')
  expect(findListed(tool, [{ ...other, checksum: 'A'.repeat(64) }])?.id).toBe('other')
  const unsigned = { ...tool, checksum: undefined }
  expect(findListed(unsigned, [{ ...unsigned, id: 'other' }])).toBeUndefined()
})

it('leaves out a broken entry and keeps the rest', async () => {
  github(REPO, RELEASE)
  const dir = await mkdtemp(join(tmpdir(), 'community-'))
  await writeFile(join(dir, 'README.md'), 'not an entry')
  await writeFile(join(dir, 'tool.json'), JSON.stringify(ENTRY))
  await writeFile(join(dir, 'broken.json'), '{}')
  const { payloads, dropped } = await readCommunity(dir, 'token')
  expect(payloads.map((p) => p.id)).toEqual(['tool'])
  expect(dropped).toEqual(['community/broken.json: missing repo, file, name, category, description'])
})
