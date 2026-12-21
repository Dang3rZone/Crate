import type { Entry } from './types.ts'

/** Where each payload's own page lives. Shared by the indexer, which writes the pages, and the store, which links to them. */

/** Ids become folder names, so only plain ones get a page. */
export const hasPage = (p: Pick<Entry, 'id'>) => /^[a-z0-9][a-z0-9._-]*$/i.test(p.id) && !p.id.includes('..')
export type Lang = 'en' | 'es'
export const LANGS: Lang[] = ['en', 'es']
/** English pages at p/<id>/, Spanish ones at es/p/<id>/, next to the Spanish store. */
export const pagePath = (p: Pick<Entry, 'id'>, lang: Lang = 'en') => `${lang === 'es' ? 'es/' : ''}p/${p.id}/`
