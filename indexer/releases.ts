import { isNewer, repoKey } from './build.ts'
import { get } from './community.ts'
import type { Payload } from './types.ts'

export interface Release {
  tag_name: string
  published_at: string
  assets: { name: string; browser_download_url: string; digest?: string | null }[]
}

const DOWNLOAD = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/releases\/download\/([^/]+)\/([^/]+)$/i
// GitHub's lookups are fast, but too many at once trip its abuse limits.
const AT_ONCE = 20

/** The repo a payload downloads from, when that's the payload's own repo. */
export function releaseRepo(p: Payload): string | undefined {
  const repo = DOWNLOAD.exec(p.url)?.[1].toLowerCase()
  return repo && repo === repoKey(p.source) ? repo : undefined
}

/** Moves a payload to its repo's latest full release when that has the same file and is newer. Otherwise the catalog's version stays. */
export function follow(p: Payload, release: Release): Payload {
  const [, , tag, file] = DOWNLOAD.exec(p.url)!
  const name = decodeURIComponent(file)
  const bare = (v: string) => decodeURIComponent(v).replace(/^v/i, '')
  // A file named after its version, like tool-v1.2.elf, is the same file in the next release. Only full versions, so v1 can't hit every 1.
  const renamed = /\d\.\d/.test(bare(tag)) ? name.replaceAll(bare(tag), bare(release.tag_name)) : name
  const asset = release.assets.find((a) => a.name === name || a.name === renamed)
  // GitHub has no digest for files uploaded before mid 2025, and Crate never lists a newer file without one.
  const checksum = asset?.digest?.replace('sha256:', '')
  if (!asset || !checksum || !isNewer(release.tag_name, p.version)) return p
  return { ...p, filename: asset.name, url: asset.browser_download_url, version: release.tag_name, checksum, last_update: release.published_at }
}

/** The latest full release of each repo. One that fails is left out, so its payloads keep the catalog's version. */
export async function latestReleases(repos: string[], token: string): Promise<Map<string, Release>> {
  const found = new Map<string, Release>()
  for (let i = 0; i < repos.length; i += AT_ONCE) {
    await Promise.all(
      repos.slice(i, i + AT_ONCE).map((r) =>
        get(`${r}/releases/latest`, token, 'no full release').then(
          (release) => found.set(r, release),
          () => {},
        ),
      ),
    )
  }
  return found
}
