import { useRef, useState } from 'react'
import { LISTS } from './catalog.ts'
import { Sheet } from './Sheet.tsx'

function SourceUrl({ label, about, url }: { label: string; about: string; url: string }) {
  const [copied, setCopied] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  // Where the clipboard isn't allowed, the URL gets selected so it can be copied by hand.
  const copy = () =>
    navigator.clipboard ? navigator.clipboard.writeText(url).then(() => setCopied(true), () => input.current?.select()) : input.current?.select()

  return (
    <div className="source">
      <label htmlFor={`source-${label}`}>
        <strong>{label}</strong> · {about}
      </label>
      <div className="copy">
        <input ref={input} id={`source-${label}`} readOnly value={url} onFocus={(e) => e.target.select()} />
        <button className="button" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

export function AddGuide({ onClose }: { onClose: () => void }) {
  return (
    <Sheet label="Add Crate to Payload Manager" onClose={onClose}>
      <h2>Add Crate to Payload Manager</h2>
      <p>You choose here, on your phone or PC. Payload Manager installs and updates the payloads on your PS5.</p>
      <ol>
        <li>Copy a list. You can come back for more.</li>
      </ol>
      {LISTS.map((l) => (
        <SourceUrl key={l.id} label={l.label} about={l.about} url={new URL(l.file, location.href).href} />
      ))}
      <ol start={2}>
        <li>On the PS5, open Payload Manager and go to Settings, Manage Sources. It shows a QR code and an address.</li>
        <li>Scan the code with your phone, or type the address in your PC's browser. Payload Manager opens there.</li>
        <li>On that page, go to Settings, Manage Sources, press Add Source, paste the URL and press Add.</li>
        <li>Back on the PS5, the payloads are in Get Payloads. You only do this once per list.</li>
      </ol>
    </Sheet>
  )
}
