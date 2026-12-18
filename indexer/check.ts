// Checks the community files a PR adds or changes, and marks on each one what's wrong with it.
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { findListed, resolve } from './community.ts'
import type { Payload } from './types.ts'

const CATALOG = 'https://dang3rzone.github.io/Crate/catalog.json'

// CI runs on the merge commit, so its first parent is the branch the PR goes into.
const changed = (filter: string) =>
  execFileSync('git', ['diff', '--no-renames', '--name-only', '-z', `--diff-filter=${filter}`, 'HEAD^1', '--', 'community/*.json'], { encoding: 'utf8' })
    .split('\0')
    .filter(Boolean)
/** Entries come from anyone, so their text can't be allowed to start a workflow command of its own. */
const escape = (s: string, chars = /[%\r\n]/g) => s.replace(chars, encodeURIComponent)

const added = new Set(changed('A'))
const listed: Payload[] = added.size ? (await (await fetch(CATALOG)).json()).payloads : []
for (const path of changed('AM')) {
  try {
    const p = await resolve(path.replace('community/', ''), await readFile(path, 'utf8'), process.env.GITHUB_TOKEN ?? '')
    const same = added.has(path) && findListed(p, listed)
    if (same) throw new Error(`already in the store as ${same.id}`)
    console.log(`${path} is ready: ${p.filename} ${p.version}`)
  } catch (e) {
    console.log(`::error file=${escape(path, /[%\r\n:,]/g)}::${escape((e as Error).message)}`)
    process.exitCode = 1
  }
}
