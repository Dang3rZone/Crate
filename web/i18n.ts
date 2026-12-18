import { ES } from './es.ts'

/** Spanish when the browser's first language is Spanish, English otherwise. */
export const LANG = navigator.languages?.[0]?.toLowerCase().startsWith('es') ? 'es' : 'en'

/** The English text is the key. {name} slots are filled from values, and anything without a translation stays English. */
export function t(text: string, values: Record<string, string | number> = {}): string {
  const out = (LANG === 'es' && ES[text]) || text
  return out.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]))
}
