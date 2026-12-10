// Read a cooking duration out of a free-text step such as "Simmer for 10 min"
// or "Rest 1 hour 30 minutes". Returns the duration in seconds, or null when
// no duration is stated.

const UNIT_SECONDS = {
  s: 1,
  sec: 1,
  secs: 1,
  second: 1,
  seconds: 1,
  m: 60,
  min: 60,
  mins: 60,
  minute: 60,
  minutes: 60,
  h: 3600,
  hr: 3600,
  hrs: 3600,
  hour: 3600,
  hours: 3600,
}

export function parseStepDuration(text) {
  const source = String(text || '')
  if (!source.trim()) return null
  let total = 0
  let found = false
  const pattern = /(\d+(?:[.,]\d+)?)\s*(seconds?|secs?|sec|s|minutes?|mins?|min|m|hours?|hrs?|hr|h)\b/gi
  for (const match of source.matchAll(pattern)) {
    const value = Number(String(match[1]).replace(',', '.'))
    const unit = String(match[2]).toLowerCase()
    if (!Number.isFinite(value) || value <= 0) continue
    if (!(unit in UNIT_SECONDS)) continue
    total += value * UNIT_SECONDS[unit]
    found = true
  }
  if (!found || !Number.isFinite(total) || total <= 0) return null
  return Math.round(total)
}

export function formatDuration(seconds) {
  const value = Math.max(0, Math.round(Number(seconds) || 0))
  const hours = Math.floor(value / 3600)
  const minutes = Math.floor((value % 3600) / 60)
  const secs = value % 60
  const parts = []
  if (hours) parts.push(`${hours}h`)
  if (minutes || hours) parts.push(`${minutes}m`)
  parts.push(`${String(secs).padStart(2, '0')}s`)
  return parts.join(' ')
}
