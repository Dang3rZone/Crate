import type { Entry, List, Payload, Repo } from './types.ts'

export function repoKey(source: string): string | undefined {
  const m = /github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(source)
  return m ? `${m[1]}/${m[2].replace(/\.git$/, '')}`.toLowerCase() : undefined
}

const DAY = 86_400_000
const parts = (v: string) => v.split(/\D+/).filter(Boolean).map(Number)

function isNewer(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return d > 0
  }
  return false
}

export function build(atlas: Payload[], mirror: Payload[], repos: Map<string, Repo>, lists: List[], now = Date.now()) {
  const byId = new Map<string, Payload>()
  for (const p of [...atlas, ...mirror]) {
    const seen = byId.get(p.id)
    if (!seen || isNewer(p.version, seen.version)) byId.set(p.id, p)
  }

  const iconById = new Map<string, string>()
  const iconByRepo = new Map<string, string>()
  for (const p of mirror) {
    if (!p.icon_key) continue
    iconById.set(p.id, p.icon_key)
    const repo = repoKey(p.source)
    if (repo) iconByRepo.set(repo, p.icon_key)
  }

  const kept: Entry[] = []
  const dropped: string[] = []
  for (const p of byId.values()) {
    const key = repoKey(p.source)
    const repo = key && repos.get(key)
    if (!key) dropped.push(`${p.id}: no GitHub source`)
    else if (!repo) dropped.push(`${p.id}: repo not found`)
    else {
      const days = (now - Date.parse(repo.lastCommit)) / DAY
      const list = lists.find((l) => repo.stars >= l.minStars && days <= l.activeDays)
      const last_commit = repo.lastCommit.slice(0, 10)
      if (!list) dropped.push(`${p.id}: ${repo.stars} stars, last commit ${last_commit}`)
      else {
        const icon_key = iconById.get(p.id) ?? iconByRepo.get(key)
        const crate = { list: list.id, stars: repo.stars, last_commit }
        kept.push({ ...p, last_update: p.last_update.slice(0, 10), ...(icon_key && { icon_key }), crate })
      }
    }
  }
  kept.sort((a, b) => a.id.localeCompare(b.id))
  return { kept, dropped }
}
