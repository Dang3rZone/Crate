// Sources spell some categories differently. Typos map to the name everyone else uses.
// Keys are lowercase. Add a line here when a source's typo shows up as its own category.
const ALIASES: Record<string, string> = {
  hmebrew: 'Homebrew',
}

/** Gives every kept payload one spelling per category: aliases first, then the first spelling seen. */
export function unifyCategories<T extends { category?: string }>(payloads: T[]): T[] {
  const seen = new Map<string, string>()
  return payloads.map((p) => {
    const name = p.category?.trim() || 'Other'
    const key = name.toLowerCase()
    const category = ALIASES[key] ?? seen.get(key) ?? name
    seen.set(key, category)
    return { ...p, category }
  })
}
