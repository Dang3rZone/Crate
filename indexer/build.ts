import type { Entry, Payload } from './types.ts'

export function repoKey(source: string): string | undefined {
  const m = /github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(source)
  return m ? `${m[1]}/${m[2].replace(/\.git$/, '')}`.toLowerCase() : undefined
}

const parts = (v: string) => v.split(/\D+/).filter(Boolean).map(Number)

function isNewer(a: string, b: string): boolean {
  const [x, y] = [parts(a), parts(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return d > 0
  }
  return false
}

export function build(atlas: Payload[], mirror: Payload[], stars: Map<string, number>, minStars: number) {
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
    const repo = repoKey(p.source)
    const count = repo ? stars.get(repo) : undefined
    if (!repo) dropped.push(`${p.id}: no GitHub source`)
    else if (count === undefined) dropped.push(`${p.id}: repo not found`)
    else if (count < minStars) dropped.push(`${p.id}: ${count} stars`)
    else {
      const icon_key = iconById.get(p.id) ?? iconByRepo.get(repo)
      kept.push({ ...p, last_update: p.last_update.slice(0, 10), ...(icon_key && { icon_key }), stars: count })
    }
  }
  kept.sort((a, b) => a.id.localeCompare(b.id))
  return { kept, dropped }
}
