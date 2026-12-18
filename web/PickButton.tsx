export interface PickProps {
  picked: boolean
  onPick: () => void
}

export function PickButton({ name, picked, onPick }: PickProps & { name: string }) {
  const text = picked ? 'Remove from my list' : 'Add to my list'
  return (
    <button className="pick" aria-label={`${text}: ${name}`} onClick={onPick}>
      {text}
    </button>
  )
}
