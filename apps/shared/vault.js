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
 * Snapshot bookkeeping lives under its own key prefix and is never captured
 * into a snapshot or a backup file.
 */

const FORMAT = 'censorislabs-backup'
const VERSION = 1
export const VAULT_PREFIX = 'censorislabs-vault:'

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
  maxBytes = 3_000_000,
  now = () => Date.now(),
} = {}) {
  if (!appId) throw new Error('createVault needs an appId')
  const indexKey = `${VAULT_PREFIX}${appId}:snapshots`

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

  function writeIndex(list) {
    if (!storage) throw new Error('This app cannot reach local storage, so snapshots are unavailable.')
    let attempt = list.slice()
    for (;;) {
      try {
        storage.setItem(indexKey, JSON.stringify(attempt))
        return attempt
      } catch {
        // Out of room: drop the oldest copy rather than lose the newest one.
        if (attempt.length <= 1) {
          throw new Error('There is no room left for a snapshot on this device. Download a backup file instead.')
        }
        attempt = attempt.slice(0, -1)
      }
    }
  }

  /** Records the current state, newest first. Returns null when nothing changed. */
  function snapshot() {
    if (!available) return null
    const data = capture()
    const keys = Object.keys(data)
    if (keys.length === 0) return null
    const serialized = JSON.stringify(data)
    const hash = fingerprint(serialized)
    const existing = readIndex()
    if (existing[0]?.hash === hash) return existing[0]
    const entry = { at: now(), bytes: serialized.length, keys: keys.length, hash, data }
    let next = [entry, ...existing]
    if (next.length > keep) next = next.slice(0, keep)
    while (next.length > 1 && next.reduce((sum, item) => sum + item.bytes, 0) > maxBytes) next = next.slice(0, -1)
    return writeIndex(next)[0]
  }

  /** Snapshot metadata only; the payload never leaves this module. */
  function snapshots() {
    return readIndex().map((entry) => ({ at: entry.at, bytes: entry.bytes, keys: entry.keys }))
  }

  function apply(data) {
    if (!available) throw new Error('This app cannot reach local storage, so nothing can be restored.')
    const restored = Object.entries(data)
    if (restored.length === 0) throw new Error('That backup has no data in it.')
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index)
      if (key && !key.startsWith(VAULT_PREFIX) && !(key in data)) storage.removeItem(key)
    }
    for (const [key, value] of restored) storage.setItem(key, value)
  }

  function keepCurrent() {
    try {
      snapshot()
    } catch {
      // A full device must not stop a restore the user asked for.
    }
  }

  function restore(index) {
    const entry = readIndex()[index]
    if (!entry) throw new Error('That snapshot is no longer on this device.')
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
