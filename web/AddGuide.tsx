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
      <p>Add a list once and Payload Manager keeps it current on its own. You can add both.</p>
      {LISTS.map((l) => (
        <SourceUrl key={l.id} label={l.label} about={l.about} url={new URL(l.file, location.href).href} />
      ))}
      <ol>
        <li>Open Payload Manager and go to Settings, Manage Sources.</li>
        <li>Press Add Source and paste the URL.</li>
        <li>Press Add.</li>
      </ol>
      <p className="note">Typing a URL on the console is slow. Opening Payload Manager's page from a phone or PC and pasting it there is easier.</p>
    </Sheet>
  )
}
