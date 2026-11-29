/**
 * Snapshots and file backups for apps whose only store is localStorage.
 *
 * A diary, a reading log or a game's progress lives inside the Electron
 * profile, and nothing outside it. Two protections:
 *
 *  1. Rotating snapshots kept on the device, so a bad migration, a partial
 *     write or a mistaken restore can be undone without asking the user to
 *     remember anything.
 *  2. An explicit JSON file the user downloads and keeps elsewhere. This is
 *     the copy that survives clearing the profile or reinstalling the app.
 *
 * Snapshots share the origin's storage with the live data, so they are a
 * guest there: a snapshot is only written while the app keeps a reserve of
 * free space, older snapshots are dropped before new ones take room, and a
 * refused snapshot is simply skipped. A snapshot must never be the reason the
 * app's own save fails.
 *
 * Snapshot bookkeeping lives under its own key prefix and is never captured
 * into a snapshot or a backup file.
 */

const FORMAT = 'censorislabs-backup'
const VERSION = 1
export const VAULT_PREFIX = 'censorislabs-vault:'

/**
 * localStorage is around five megabytes per origin, counted as UTF-16, so a
 * safe figure is a little over two million characters. Guessing low only
 * costs extra snapshots; guessing high would let a snapshot eat the space the
 * app needs for its next save.
 */
const DEFAULT_QUOTA_CHARS = 2_500_000
/** Room the app itself needs, so its next save cannot run out of space. */
const DEFAULT_RESERVE_CHARS = 400_000

/** Cheap content check so an unchanged app does not write a duplicate copy. */
function fingerprint(text) {
  let hash = 5381
  for (let index = 0; index < text.length; index += 1) hash = ((hash << 5) + hash + text.charCodeAt(index)) | 0
  return String(hash)
}

export function createVault({
  appId,
  storage = typeof localStorage === 'undefined' ? null : localStorage,
  keep = 5,
  quota = DEFAULT_QUOTA_CHARS,
  reserve = Math.max(DEFAULT_RESERVE_CHARS, Math.round(quota * 0.1)),
  maxBytes = Math.max(200_000, Math.round((quota - reserve) * 0.5)),
  now = () => Date.now(),
  hasData,
  describe,
  warn,
} = {}) {
  if (!appId) throw new Error('createVault needs an appId')
  const indexKey = `${VAULT_PREFIX}${appId}:snapshots`

  /**
   * A state is only worth copying when the app has data in it. An app that has
   * written nothing but its theme, or whose vault does not exist yet, would
   * otherwise leave a Restore row whose only effect is to clear the app.
   */
  const carriesData = (data) => typeof hasData !== 'function' || hasData(data)

  const available = (() => {
    if (!storage) return false
    try {
      const probe = `${VAULT_PREFIX}probe`
      storage.setItem(probe, '1')
      storage.removeItem(probe)
      return true
    } catch {
      return false
    }
  })()

  /** Every key this app owns, excluding the vault's own bookkeeping. */
  function capture() {
    const data = {}
    if (!storage) return data
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (!key || key.startsWith(VAULT_PREFIX)) continue
      const value = storage.getItem(key)
      if (value !== null) data[key] = value
    }
    return data
  }

  /** Characters the origin is using right now, the vault's own keys included. */
  function usedChars() {
    let total = 0
    if (!storage) return total
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (!key) continue
      total += key.length + (storage.getItem(key)?.length ?? 0)
    }
    return total
  }

  function indexChars() {
    try {
      return storage?.getItem(indexKey)?.length ?? 0
    } catch {
      return 0
    }
  }

  function readIndex() {
    try {
      const raw = storage?.getItem(indexKey)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter((entry) => entry && typeof entry === 'object' && entry.data && typeof entry.data === 'object')
    } catch {
      return []
    }
  }

  /**
   * Writes the ring if it leaves the app's reserve untouched, dropping the
   * oldest copy first when it does not. Returns the stored ring, or null when
   * even one copy would crowd the app — in which case nothing is written.
   */
  function persist(list) {
    if (!storage) return null
    let attempt = list.slice()
    for (;;) {
      const text = JSON.stringify(attempt)
      const projected = usedChars() - indexChars() + text.length
      if (projected + reserve <= quota) {
        try {
          storage.setItem(indexKey, text)
          return attempt
        } catch {
          // The real quota is smaller than assumed; trim and try again.
        }
      }
      if (attempt.length <= 1) return null
      attempt = attempt.slice(0, -1)
    }
  }

  /** Frees space by discarding this vault's own snapshots, oldest first. */
  function dropSnapshots(needChars) {
    const list = readIndex()
    if (list.length === 0) return 0
    const before = indexChars()
    let trimmed = list.slice()
    // Keep dropping until the rewritten index gives back what is needed; an
    // empty ring removes the key outright and returns all of its space.
    while (trimmed.length > 0 && before - indexText(trimmed).length < needChars) trimmed.pop()
    const after = trimmed.length === 0 ? 0 : indexText(trimmed).length
    if (after === before) return 0
    try {
      if (after === 0) storage.removeItem(indexKey)
      else storage.setItem(indexKey, indexText(trimmed))
    } catch {
      try {
        storage.removeItem(indexKey)
      } catch {
        return 0
      }
    }
    return Math.max(0, before - after)
  }

  /** The snapshot ring exactly as it is stored, so its size can be measured. */
  function indexText(list) {
    return list.length === 0 ? '' : JSON.stringify(list)
  }

  /** Records the current state, newest first. Returns null when it is not kept. */
  function snapshot() {
    if (!available) return null
    try {
      const data = capture()
      const keys = Object.keys(data)
      if (keys.length === 0 || !carriesData(data)) return null
      const serialized = JSON.stringify(data)
      const hash = fingerprint(serialized)
      const existing = readIndex()
      if (existing[0]?.hash === hash) return existing[0]
      const entry = { at: now(), bytes: serialized.length, keys: keys.length, hash, data }
      let next = [entry, ...existing]
      if (next.length > keep) next = next.slice(0, keep)
      while (next.length > 1 && next.reduce((sum, item) => sum + item.bytes, 0) > maxBytes) next = next.slice(0, -1)
      return persist(next)?.[0] ?? null
    } catch {
      // A snapshot is a convenience; it never gets to break the caller.
      return null
    }
  }

  /** Snapshot metadata only; the payload never leaves this module. */
  function snapshots() {
    // Copies that predate the app's data are left out: they have nothing to put
    // back. Each kept copy reports its ring position, which is what restore()
    // takes, so a Restore button still targets the copy it was drawn from.
    return readIndex().flatMap((entry, index) => carriesData(entry.data)
      ? [{
          at: entry.at,
          bytes: entry.bytes,
          keys: entry.keys,
          index,
          summary: typeof describe === 'function' ? describe(entry.data) : '',
          warning: typeof warn === 'function' ? warn(entry.data) || '' : '',
        }]
      : [])
  }

  function apply(data) {
    if (!available) throw new Error('This app cannot reach local storage, so nothing can be restored.')
    const restored = Object.entries(data)
    if (restored.length === 0) throw new Error('That backup has no data in it.')

    const incoming = restored.reduce((sum, [key, value]) => sum + key.length + value.length, 0)
    let replaced = 0
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (!key || key.startsWith(VAULT_PREFIX) || key in data) continue
      replaced += key.length + (storage.getItem(key)?.length ?? 0)
    }

    // The snapshot ring keeps its slot here; only the app's own keys are replaced.
    let projected = usedChars() - replaced + incoming
    while (projected > quota) {
      // The data the user asked for outranks the copies we made for safety.
      const before = usedChars()
      dropSnapshots(projected - quota)
      if (usedChars() >= before) break
      projected = usedChars() - replaced + incoming
    }
    if (projected > quota) throw new Error('There is not enough room on this device for that data. Free some space and try again.')

    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index)
      if (key && !key.startsWith(VAULT_PREFIX) && !(key in data)) storage.removeItem(key)
    }
    for (const [key, value] of restored) storage.setItem(key, value)
  }

  function keepCurrent() {
    // snapshot() already declines rather than crowding the app.
    snapshot()
  }

  function restore(index) {
    const entry = readIndex()[index]
    if (!entry) throw new Error('That snapshot is no longer on this device.')
    if (!carriesData(entry.data)) throw new Error('That copy was made before this app had any data, so there is nothing to put back.')
    keepCurrent()
    apply(entry.data)
    return { keys: Object.keys(entry.data).length, at: entry.at }
  }

  function exportBackup() {
    return {
      app: appId,
      format: FORMAT,
      version: VERSION,
      exportedAt: new Date(now()).toISOString(),
      data: capture(),
    }
  }

  function exportText() {
    return `${JSON.stringify(exportBackup(), null, 2)}\n`
  }

  function importText(text) {
    let envelope
    try {
      envelope = JSON.parse(text)
    } catch {
      throw new Error('That file is not a JSON backup.')
    }
    if (!envelope || typeof envelope !== 'object') throw new Error('That file is not a Censoris backup.')
    if (envelope.format !== FORMAT) throw new Error('That file is not a Censoris backup.')
    if (envelope.version !== VERSION) throw new Error(`That backup is version ${envelope.version ?? '?'}; this app reads version ${VERSION}.`)
    if (envelope.app !== appId) throw new Error(`That backup was made by ${envelope.app || 'another app'}, not ${appId}.`)
    if (!envelope.data || typeof envelope.data !== 'object' || Array.isArray(envelope.data)) throw new Error('That backup has no data in it.')
    for (const [key, value] of Object.entries(envelope.data)) {
      if (typeof value !== 'string') throw new Error(`That backup is damaged: ${key} is not text.`)
    }
    keepCurrent()
    apply(envelope.data)
    return { keys: Object.keys(envelope.data).length, exportedAt: envelope.exportedAt || '' }
  }

  return { appId, available, capture, snapshot, snapshots, restore, exportBackup, exportText, importText }
}

/**
 * Automatic snapshots for an app that changes often: at most one copy per
 * `gap`, taken just before a write replaces the stored state, plus `force` for
 * moments that deserve an exact copy (a restore). It shares createVault's ring,
 * quota behaviour and restore path, so an app can add the protection without
 * reimplementing any of it.
 */
export function createSnapshotKeeper({ gap = 60_000, now = () => Date.now(), ...options } = {}) {
  const vault = createVault({ ...options, now })
  let lastAt = 0

  function snapshot({ force = false } = {}) {
    const at = now()
    if (!force && lastAt && at - lastAt < gap) return null
    const kept = vault.snapshot()
    // A copy that was refused (nothing to keep, or no room) must not start the gap.
    if (kept) lastAt = at
    return kept
  }

  return { vault, snapshot, list: () => vault.snapshots(), restore: (index) => vault.restore(index) }
}
