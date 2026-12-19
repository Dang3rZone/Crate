import { t } from './i18n.ts'

export interface PickProps {
  picked: boolean
  onPick: () => void
}

export function PickButton({ name, picked, onPick }: PickProps & { name: string }) {
  const text = picked ? t('Remove from my list') : t('Add to my list')
  return (
    <button className="pick" aria-label={`${text}: ${name}`} onClick={onPick}>
      {text}
    </button>
  )
}
