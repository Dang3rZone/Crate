import type { Entry } from './types.ts'

// Payloads nobody needs to choose between anymore, kept by hand: what replaces each one and why.
export const REPLACED = [
  { id: 'kstuff-lite-echostretch', by: 'kstuff-ng', why: 'The newer kstuff by the same author, for firmware 1.00 to 13.60.' },
  { id: 'kstuff-lite-drakmor-fpkg-optimized', by: 'kstuff-ng', why: 'A test build, and kstuff-ng supports FPKGs too.' },
  { id: 'webserv', by: 'websrv', why: 'The same payload from the same repo, listed twice.' },
  { id: 'ps5-debug-ng', by: 'ps5debug-ng', why: 'The same project listed twice, this one with an older version.' },
  { id: 'game-compressor', by: 'ps5-game-compressor', why: 'The same project, continued in a newer repo.' },
]

/** Leaves out replaced payloads and pre-releases, but only while what should be used instead is in the catalog. */
export function dropReplaced(kept: Entry[], replaced: typeof REPLACED) {
  const ids = new Set(kept.map((p) => p.id))
  const byId = new Map(replaced.map((r) => [r.id, r]))
  const dropped: string[] = []
  const payloads = kept.filter(({ id }) => {
    const r = byId.get(id)
    const stable = id.replace(/-(pre-release|beta)$/, '')
    if (r && ids.has(r.by)) dropped.push(`${id}: replaced by ${r.by}. ${r.why}`)
    else if (stable !== id && ids.has(stable)) dropped.push(`${id}: pre-release of ${stable}`)
    else return true
    return false
  })
  return { payloads, dropped }
}
