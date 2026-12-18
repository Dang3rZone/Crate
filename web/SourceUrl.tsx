import { useId, useRef, useState } from 'react'

export function SourceUrl({ label, about, url }: { label: string; about: string; url: string }) {
  const [copied, setCopied] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  // Where the clipboard isn't allowed, the URL gets selected so it can be copied by hand.
  const copy = () =>
    navigator.clipboard ? navigator.clipboard.writeText(url).then(() => setCopied(true), () => input.current?.select()) : input.current?.select()

  return (
    <div className="source">
      <label htmlFor={id}>
        <strong>{label}</strong> · {about}
      </label>
      <div className="copy">
        <input ref={input} id={id} readOnly value={url} onFocus={(e) => e.target.select()} />
        <button className="button" onClick={copy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}
