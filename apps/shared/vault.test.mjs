import test from 'node:test'
import assert from 'node:assert/strict'
import { createVault, VAULT_PREFIX } from './vault.js'

/** A localStorage stand-in that can refuse writes the way a full device does. */
class FakeStorage {
  constructor({ limit = Infinity, seed = {} } = {}) {
    this.limit = limit
    this.map = new Map(Object.entries(seed).map(([key, value]) => [key, String(value)]))
  }
  get length() {
    return this.map.size
  }
  key(index) {
    return [...this.map.keys()][index] ?? null
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null
  }
  setItem(key, value) {
    const next = new Map(this.map)
    next.set(key, String(value))
    let used = 0
    for (const [name, text] of next) used += name.length + text.length
    if (used > this.limit) throw Object.assign(new Error('QuotaExceededError'), { name: 'QuotaExceededError' })
    this.map = next
  }
  removeItem(key) {
    this.map.delete(key)
  }
}

const diary = (note) => JSON.stringify({ entries: [{ at: '2026-11-29', note }] })

test('captures the app keys and leaves vault bookkeeping out', () => {
  const storage = new FakeStorage({ seed: { 'censoris-kcal-v2': diary('a'), 'censorislabs-theme': 'ocean' } })
  const vault = createVault({ appId: 'calorie-calculator', storage })
  vault.snapshot()
  assert.deepEqual(Object.keys(vault.capture()).sort(), ['censoris-kcal-v2', 'censorislabs-theme'])
  assert.ok(storage.getItem(`${VAULT_PREFIX}calorie-calculator:snapshots`))
})

test('keeps a rotating set, newest first, and skips unchanged states', () => {
  let clock = 1_000
  const storage = new FakeStorage()
  const vault = createVault({ appId: 'diary', storage, keep: 3, now: () => (clock += 1_000) })
  for (const note of ['one', 'two', 'three', 'four']) {
    storage.setItem('diary-v1', diary(note))
    vault.snapshot()
  }
  const entries = vault.snapshots()
  assert.equal(entries.length, 3)
  assert.ok(entries[0].at > entries[2].at)
  vault.snapshot()
  assert.equal(vault.snapshots().length, 3, 'an unchanged state must not add a copy')
  assert.match(storage.getItem(`${VAULT_PREFIX}diary:snapshots`), /four/)
})

test('a backup file restores into a fresh, empty profile', () => {
  const old = new FakeStorage({ seed: { 'reading-log': diary('chapter 4'), 'censorislabs-theme': 'ember' } })
  const backup = createVault({ appId: 'reading-tracker', storage: old }).exportText()
  assert.doesNotMatch(backup, new RegExp(VAULT_PREFIX), 'bookkeeping never leaks into a backup')

  const fresh = new FakeStorage()
  const restored = createVault({ appId: 'reading-tracker', storage: fresh }).importText(backup)
  assert.equal(restored.keys, 2)
  assert.equal(fresh.getItem('reading-log'), diary('chapter 4'))
  assert.equal(fresh.getItem('censorislabs-theme'), 'ember')
  assert.equal(fresh.length, 2, 'nothing but the backup keys is written')
})

test('import replaces the old state instead of merging into it', () => {
  const source = new FakeStorage({ seed: { 'diary-v1': diary('kept') } })
  const backup = createVault({ appId: 'diary', storage: source }).exportText()
  const target = new FakeStorage({ seed: { 'diary-v1': diary('old'), 'diary-draft': 'stale' } })
  createVault({ appId: 'diary', storage: target }).importText(backup)
  assert.equal(target.getItem('diary-v1'), diary('kept'))
  assert.equal(target.getItem('diary-draft'), null)
})

test('a snapshot restores after the data is wiped, and keeps the pre-restore state', () => {
  const storage = new FakeStorage()
  const vault = createVault({ appId: 'diary', storage })
  storage.setItem('diary-v1', diary('saved'))
  vault.snapshot()
  storage.removeItem('diary-v1')
  vault.snapshot()
  assert.equal(vault.snapshots().length, 1, 'an empty store is not worth a snapshot')
  const restored = vault.restore(0)
  assert.equal(restored.keys, 1)
  assert.equal(storage.getItem('diary-v1'), diary('saved'))
  assert.throws(() => vault.restore(9), /no longer on this device/)
})

test('refuses files from another app, another format or a damaged payload', () => {
  const storage = new FakeStorage({ seed: { 'diary-v1': diary('mine') } })
  const vault = createVault({ appId: 'diary', storage })
  const envelope = { app: 'diary', format: 'censorislabs-backup', version: 1, data: { 'diary-v1': diary('theirs') } }
  const cases = [
    ['not json at all', /not a JSON backup/],
    [JSON.stringify({ ...envelope, format: 'something-else' }), /not a Censoris backup/],
    [JSON.stringify({ ...envelope, version: 99 }), /version 99/],
    [JSON.stringify({ ...envelope, app: 'war-watch' }), /made by war-watch/],
    [JSON.stringify({ ...envelope, data: {} }), /no data/],
    [JSON.stringify({ ...envelope, data: { 'diary-v1': 42 } }), /damaged/],
  ]
  for (const [text, pattern] of cases) {
    assert.throws(() => vault.importText(text), pattern)
    assert.equal(storage.getItem('diary-v1'), diary('mine'), 'a refused import changes nothing')
  }
})

test('a full device keeps the newest snapshot instead of failing', () => {
  const storage = new FakeStorage({ limit: 700 })
  const vault = createVault({ appId: 'diary', storage, keep: 5 })
  for (let index = 0; index < 6; index += 1) {
    storage.setItem('diary-v1', diary(`entry ${index} ${'x'.repeat(60)}`))
    assert.doesNotThrow(() => vault.snapshot())
  }
  assert.ok(vault.snapshots().length >= 1)
  assert.match(storage.getItem(`${VAULT_PREFIX}diary:snapshots`), /entry 5/)
})
