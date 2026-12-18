import { LISTS } from './catalog.ts'
import { Sheet } from './Sheet.tsx'
import { SourceUrl } from './SourceUrl.tsx'
import { t } from './i18n.ts'

export function AddGuide({ myUrl, onClose }: { myUrl?: string; onClose: () => void }) {
  return (
    <Sheet label={t('Add Crate to Payload Manager')} onClose={onClose}>
      <h2>{t('Add Crate to Payload Manager')}</h2>
      <p>{t('You choose here, on your phone or PC. Payload Manager installs and updates the payloads on your PS5.')}</p>
      <ol>
        <li>{t('Copy a list. You can come back for more.')}</li>
      </ol>
      {myUrl && <SourceUrl label={t('My list')} about={t('Only the payloads you picked')} url={myUrl} />}
      {LISTS.map((l) => (
        <SourceUrl key={l.id} label={t(l.label)} about={t(l.about)} url={new URL(l.file, location.href).href} />
      ))}
      <ol start={2}>
        <li>{t('On the PS5, open Payload Manager and go to Settings, Manage Sources. It shows a QR code and an address.')}</li>
        <li>{t("Scan the code with your phone, or type the address in your PC's browser. Payload Manager opens there.")}</li>
        <li>{t('On that page, go to Settings, Manage Sources, press Add Source, paste the URL and press Add.')}</li>
        <li>{t('Back on the PS5, the payloads are in Get Payloads. You only do this once per list.')}</li>
      </ol>
    </Sheet>
  )
}
