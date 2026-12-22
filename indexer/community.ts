import { readdir, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import type { Payload } from './types.ts'

const FIELDS = ['repo', 'file', 'name', 'category', 'description'] as const
// Keeps throwaway repos out. Checked on every run, so a repo recreated under an old name drops out too.
const MIN_AGE_DAYS = 30

export async function get(path: string, token: string, missing: string) {
  const res = await fetch(`https://api.github.com/repos/${path}`, { headers: { authorization: `bearer ${token}` } })
  if (res.status === 404) throw new Error(missing)
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
  return res.json()
}

/** Turns one community file into a payload from its repo's latest release, or throws what's wrong with it. */
export async function resolve(filename: string, text: string, token: string, now = Date.now()): Promise<Payload> {
  const id = /^([a-z0-9][a-z0-9._-]*)\.json$/.exec(filename)?.[1]
  if (!id) throw new Error('the file name has to look like my-payload.json')
  const entry = JSON.parse(text)
  const missing = FIELDS.filter((k) => typeof entry?.[k] !== 'string' || !entry[k].trim())
  if (missing.length) throw new Error(`missing ${missing.join(', ')}`)
  if (!/^[\w.-]+\/[\w.-]+$/.test(entry.repo)) throw new Error('repo has to look like owner/repo')

  const repo = await get(entry.repo, token, 'repo not found')
  const days = Math.floor((now - Date.parse(repo.created_at)) / 86_400_000)
  if (!(days >= MIN_AGE_DAYS)) throw new Error(`the repo is ${days} days old and needs ${MIN_AGE_DAYS}`)

  const release = await get(`${entry.repo}/releases/latest`, token, 'the repo has no full release')
  const found = release.assets.filter((a: { name: string }) => posix.matchesGlob(a.name, entry.file))
  if (found.length !== 1) throw new Error(`${entry.file} matches ${found.length} files in ${release.tag_name} and has to match one`)
  const [asset] = found
  return {
    id,
    name: entry.name,
    filename: asset.name,
    url: asset.browser_download_url,
    source: repo.html_url,
    author: repo.owner.login,
    description: entry.description,
    version: release.tag_name,
    category: entry.category,
    // GitHub has no digest for files uploaded before mid 2025.
    ...(asset.digest && { checksum: asset.digest.replace('sha256:', '') }),
    last_update: release.published_at,
  }
}

/** The payload in the store that a new entry repeats, by id or by file, so it can't take the place of one people already use. */
export const findListed = (p: Payload, listed: Payload[]) =>
  listed.find((l) => l.id === p.id || (p.checksum && l.checksum?.toLowerCase() === p.checksum))

/** Reads every community file. One that fails is left out with the reason, so it can't stop the catalog. */
export async function readCommunity(dir: string, token: string) {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json'))
  const results = await Promise.all(
    files.map(async (f) => {
      try {
        return await resolve(f, await readFile(join(dir, f), 'utf8'), token)
      } catch (e) {
        return `community/${f}: ${(e as Error).message}`
      }
    }),
  )
  return { payloads: results.filter((r) => typeof r !== 'string'), dropped: results.filter((r) => typeof r === 'string') }
}
