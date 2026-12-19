import { useEffect, useState } from 'react'
import { releaseOf } from './catalog.ts'
import { t } from './i18n.ts'

/** GitHub turns the markdown into plain text, so nothing from a release is ever rendered as HTML. */
async function fetchNotes(api: string): Promise<string> {
  const res = await fetch(api, { headers: { accept: 'application/vnd.github.text+json' } })
  if (!res.ok) throw new Error(`${api}: ${res.status}`)
  return (await res.json()).body_text ?? ''
}

/** What changed in the listed version. The notes are only read when the page opens, so they need no catalog run. */
export function ReleaseNotes({ url, version }: { url: string; version: string }) {
  const release = releaseOf(url)
  const api = release?.api
  const [notes, setNotes] = useState<string>()

  useEffect(() => {
    if (api) fetchNotes(api).then(setNotes, () => setNotes(''))
  }, [api])

  return (
    release && (
      <section>
        <h3>{t('What changed in {version}', { version })}</h3>
        <p className="notes">{notes === undefined ? t('Loading…') : notes || t('No release notes to show here.')}</p>
        <a href={release.page} target="_blank" rel="noopener noreferrer">
          {t('See the release on GitHub')}
        </a>
      </section>
    )
  )
}
