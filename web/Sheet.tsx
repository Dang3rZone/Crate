import { type ReactNode, useEffect, useRef } from 'react'
import { t } from './i18n.ts'

interface SheetProps {
  label: string
  onClose: () => void
  children: ReactNode
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

/** A label laid over the store. Escape, the close button or a press outside closes it, Tab stays inside, and focus goes back. */
export function Sheet({ label, onClose, children }: SheetProps) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    closeButton.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onCloseRef.current()
      if (e.key !== 'Tab' || !sheet.current) return
      const all = [...sheet.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const [first, last] = [all[0], all[all.length - 1]]
      const inside = sheet.current.contains(document.activeElement)
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault()
        first.focus()
      }
    }
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('keydown', onKey)
      before?.focus()
    }
  }, [])

  return (
    <div className="backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={sheet} className="sheet" role="dialog" aria-modal="true" aria-label={label}>
        <button ref={closeButton} className="close" aria-label={t('Close')} onClick={onClose}>
          ✕
        </button>
        {children}
      </div>
    </div>
  )
}
