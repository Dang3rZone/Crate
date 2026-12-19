import { SourceUrl } from './SourceUrl.tsx'
import type { useMyList } from './useMyList.ts'
import { t } from './i18n.ts'

/** What sits above the payloads on the My list tab. */
export function MyList({ ids, pending, url, editUrl, error }: ReturnType<typeof useMyList>) {
  return (
    <section className="mine" aria-label={t('My list')}>
      {!ids.length && <p>{t('Nothing here yet. Press "Add to my list" on any payload.')}</p>}
      {url && editUrl && (
        <>
          <SourceUrl label={t('My list')} about={t('Add it to Payload Manager once, changes follow within a few hours')} url={url} />
          <SourceUrl
            label={t('Private edit link')}
            about={t('Opens this list on another device. Keep it safe, anyone who has it can change your list')}
            url={editUrl} />
          <p className="note">{t("Taking a payload off the list doesn't uninstall it from your PS5.")}</p>
        </>
      )}
      <p className="note" aria-live="polite">
        {pending ? !error && t('Saving…') : url && t('Saved')}
      </p>
    </section>
  )
}
