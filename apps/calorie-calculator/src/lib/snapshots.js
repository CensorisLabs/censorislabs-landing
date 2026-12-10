import { APP_VERSION } from '../shared/version.js'

const DB_NAME = 'absolute-cal-snapshots'
const DB_VERSION = 1
const STORE = 'snapshots'
const FALLBACK_KEY = 'absolute-cal-emergency-snapshot'
export const MAX_SNAPSHOTS = 14
const AUTO_MIN_INTERVAL = 10 * 60 * 1000
const AUTO_DELAY = 12 * 1000

let databasePromise = null
let autoTimer = null
let autoPayload = null
let lifecycleBound = false

// A small deterministic checksum is enough to detect a truncated or edited
// snapshot. It is not a security signature; snapshots never leave the device.
export function fingerprint(text) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export function makeSnapshot(payload, reason = 'manual') {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload)
  const createdAt = Date.now()
  return {
    id: `snap-${createdAt.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt,
    reason,
    appVersion: APP_VERSION,
    bytes: new TextEncoder().encode(text).byteLength,
    fingerprint: fingerprint(text),
    payload: text,
    storage: 'indexeddb',
  }
}

export function verifySnapshot(record) {
  if (!record || typeof record.payload !== 'string') return { ok: false, reason: 'Snapshot payload is missing.' }
  let payload
  try {
    payload = JSON.parse(record.payload)
  } catch {
    return { ok: false, reason: 'Snapshot JSON is damaged.' }
  }
  if (fingerprint(record.payload) !== record.fingerprint) return { ok: false, reason: 'Snapshot fingerprint does not match.' }
  const data = payload?.data
  if (!data || data.version !== 2 || !Array.isArray(data.profiles) || !data.profiles.length) {
    return { ok: false, reason: 'Snapshot is not a complete AbsoluteCal backup.' }
  }
  return { ok: true, payload }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function snapshotAge(timestamp) {
  const minutes = Math.max(0, Math.floor((Date.now() - Number(timestamp)) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'yesterday' : `${days} days ago`
}

export function formatSnapshotDate(timestamp) {
  return new Date(timestamp).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function openDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable'))
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' })
          store.createIndex('createdAt', 'createdAt')
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error || new Error('Could not open the snapshot database'))
    })
  }
  return databasePromise
}

async function idbList() {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readonly')
    const request = transaction.objectStore(STORE).getAll()
    request.onsuccess = () => resolve((request.result || []).sort((a, b) => b.createdAt - a.createdAt))
    request.onerror = () => reject(request.error)
  })
}

async function idbPut(record) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite')
    transaction.objectStore(STORE).put(record)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error || new Error('Snapshot write was aborted'))
  })
}

async function idbDelete(id) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite')
    transaction.objectStore(STORE).delete(id)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
}

function readFallback() {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY)
    if (!raw) return null
    const record = JSON.parse(raw)
    return record ? { ...record, storage: 'localstorage' } : null
  } catch {
    return null
  }
}

function writeFallback(record) {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify({ ...record, storage: 'localstorage' }))
    return true
  } catch {
    return false
  }
}

export async function listSnapshots() {
  try {
    return await idbList()
  } catch {
    const fallback = readFallback()
    return fallback ? [fallback] : []
  }
}

export async function loadSnapshot(id) {
  try {
    const db = await openDatabase()
    const record = await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readonly')
      const request = transaction.objectStore(STORE).get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error)
    })
    if (record) return record
  } catch {
    // Fall through to the localStorage safety copy.
  }
  const fallback = readFallback()
  return fallback?.id === id ? fallback : null
}

async function pruneSnapshots() {
  try {
    const rows = await idbList()
    if (rows.length <= MAX_SNAPSHOTS) return
    await Promise.all(rows.slice(MAX_SNAPSHOTS).map(record => idbDelete(record.id)))
  } catch {
    // Pruning is best-effort; keeping an extra snapshot is safer than failing.
  }
}

export async function createSnapshot(payload, reason = 'manual', { force = false } = {}) {
  const record = makeSnapshot(payload, reason)
  if (reason === 'auto' && !force) {
    const rows = await listSnapshots()
    if (rows[0] && Date.now() - rows[0].createdAt < AUTO_MIN_INTERVAL) return { created: false, record: rows[0] }
  }
  try {
    await idbPut(record)
    await pruneSnapshots()
    return { created: true, record }
  } catch (error) {
    const fallback = { ...record, storage: 'localstorage' }
    if (writeFallback(fallback)) return { created: true, record: fallback, fallback: true }
    throw error
  }
}

export async function snapshotHealth() {
  const rows = await listSnapshots()
  const latest = rows[0] || null
  return {
    count: rows.length,
    max: MAX_SNAPSHOTS,
    bytes: rows.reduce((sum, record) => sum + Number(record.bytes || 0), 0),
    latest,
    latestCheck: latest ? verifySnapshot(latest) : null,
    storage: latest?.storage || 'indexeddb',
  }
}

function bindLifecycle() {
  if (lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return
  lifecycleBound = true
  window.addEventListener('pagehide', () => { flushAutoSnapshot() })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAutoSnapshot()
  })
}

export function scheduleAutoSnapshot(getPayload, delay = AUTO_DELAY) {
  autoPayload = getPayload
  if (autoTimer) clearTimeout(autoTimer)
  autoTimer = setTimeout(() => {
    autoTimer = null
    flushAutoSnapshot()
  }, delay)
  bindLifecycle()
}

export function flushAutoSnapshot() {
  if (!autoPayload) return Promise.resolve(null)
  const getPayload = autoPayload
  autoPayload = null
  if (autoTimer) {
    clearTimeout(autoTimer)
    autoTimer = null
  }
  let payload
  try {
    payload = getPayload()
  } catch {
    return Promise.resolve(null)
  }
  return createSnapshot(payload, 'auto').catch(() => null)
}
