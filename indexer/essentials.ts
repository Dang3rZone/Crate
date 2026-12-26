import type { Entry } from './types.ts'

// Picked by Dang3rZone, not by Crate's rules: a starter set for someone who just jailbroke.
// At most 8, each with the reason it's here. Haul is Dang3rZone's own project.
export const ESSENTIALS = [
  { id: 'ps5-webkit-autoloader', why: 'What you run to jailbreak the console each time you turn it on, on firmware up to 13.60.' },
  { id: 'kstuff-ng', why: 'The kernel patches homebrew needs, and the current one with package installs.' },
  { id: 'shadowmount', why: 'Mounts your game dumps on its own in the background.' },
  { id: 'kraken-mount', why: 'A light game mounter with a library, if you prefer it to ShadowMountPlus.' },
  { id: 'nanodns', why: "A DNS proxy that keeps the console from contacting Sony's servers." },
  { id: 'haul', why: 'Moves, backs up and cleans up your games. Made by Dang3rZone, who also runs Crate.' },
]

/** Marks the essentials among the kept payloads, and says which picks aren't in the catalog. */
export function markEssentials(kept: Entry[], picks: { id: string; why: string }[]) {
  const why = new Map(picks.map((p) => [p.id, p.why]))
  const payloads = kept.map((p) => (why.has(p.id) ? { ...p, crate: { ...p.crate, essential: why.get(p.id) } } : p))
  const missing = picks.filter((p) => !kept.some((k) => k.id === p.id)).map((p) => p.id)
  return { payloads, missing }
}
