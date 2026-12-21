import { ES } from './es.ts'

/** The Spanish store lives at es/, next to the English one, so search engines can index both. */
export const IN_ES = /\/es\/(index\.html)?$/.test(location.pathname)
export const LANG = IN_ES ? 'es' : 'en'
/** The store's root, where the catalog and the sources live, in either language. */
export const HOME = new URL(IN_ES ? '..' : '.', location.href).href
/** The same store in the other language, keeping what's open and any edit link. */
export const otherLanguage = () => new URL(IN_ES ? '' : 'es/', HOME).href + location.search + location.hash

const CHOICE = 'crate-lang'
/** Pressing the language link remembers it, so a Spanish browser isn't sent back to es/. */
export const pickLanguage = (lang: 'en' | 'es') => localStorage.setItem(CHOICE, lang)

/** A Spanish browser on the English store goes to es/, once, unless the visitor picked a language. */
export function spanishRedirect(): string | undefined {
  if (IN_ES || localStorage.getItem(CHOICE)) return
  if (navigator.languages?.[0]?.toLowerCase().startsWith('es')) return otherLanguage()
}

/** The English text is the key. {name} slots are filled from values, and anything without a translation stays English. */
export function t(text: string, values: Record<string, string | number> = {}): string {
  const out = (LANG === 'es' && ES[text]) || text
  return out.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]))
}
