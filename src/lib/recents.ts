export type RecentEntry = { label: string; hint: string; href: string; group: string; keywords?: string }

const KEY = 'censorislabs-recent-pages'
const LIMIT = 5

export function readRecents(): RecentEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) as RecentEntry[] : []
    return Array.isArray(parsed)
      ? parsed
          .filter(item => item && typeof item.href === 'string')
          .map(item => ({ ...item, href: item.href.startsWith('#/') ? item.href.slice(1) : item.href }))
          .slice(0, LIMIT)
      : []
  } catch {
    return []
  }
}

export function clearRecents() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Private mode or blocked storage: nothing to clear.
  }
  return []
}

export function rememberRecent(entry: RecentEntry): RecentEntry[] {
  const previous = readRecents().filter(item => item.href !== entry.href)
  const next = [{ ...entry, group: 'RECENT' }, ...previous].slice(0, LIMIT)
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Private mode or full storage: recents simply stay in memory.
  }
  return next
}
