export type SearchEntry = { to: string; title: string; label: string; terms?: string }

export function searchWorkspace(entries: readonly SearchEntry[], query: string, limit = 12): SearchEntry[] {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!normalized) return entries.slice(0, limit)
  const words = normalized.split(' ')
  return entries.map((item, index) => {
    const title = item.title.toLowerCase()
    const text = [title, item.label, item.terms].join(' ').toLowerCase()
    const priority = !words.every(word => text.includes(word)) ? 0 :
      title === normalized ? 4 : title.startsWith(normalized) ? 3 : title.includes(normalized) ? 2 : 1
    return { item, index, priority }
  }).filter(row => row.priority).sort((a, b) => b.priority - a.priority || a.index - b.index)
    .slice(0, limit).map(row => row.item)
}
