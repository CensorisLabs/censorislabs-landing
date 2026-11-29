import test from 'node:test'
import assert from 'node:assert/strict'
import { createVault, createSnapshotKeeper, VAULT_PREFIX } from './vault.js'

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

/** Characters the storage is holding, the way a browser counts them. */
function used(storage) {
  let total = 0
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    total += key.length + (storage.getItem(key)?.length ?? 0)
  }
  return total
}

test('a snapshot never eats the room the app needs to save', () => {
  const limit = 1_200
  const storage = new FakeStorage({ limit })
  const vault = createVault({ appId: 'diary', storage, quota: limit, reserve: 200 })
  storage.setItem('diary-v1', diary('x'.repeat(700)))
  assert.equal(vault.snapshot(), null, 'a copy that would crowd the app is skipped')
  assert.equal(vault.snapshots().length, 0)
  assert.ok(limit - used(storage) >= 200, 'the app keeps its reserve when the copy is refused')
  assert.doesNotThrow(() => storage.setItem('diary-v1', diary('y'.repeat(760))), 'the app can still save')
})

test('a kept snapshot leaves the reserve free for the next save', () => {
  const limit = 4_000
  const storage = new FakeStorage({ limit })
  const vault = createVault({ appId: 'diary', storage, quota: limit, reserve: 300 })
  storage.setItem('diary-v1', diary('x'.repeat(1_000)))
  assert.ok(vault.snapshot(), 'there is room for one copy')
  assert.equal(vault.snapshots().length, 1)
  assert.ok(limit - used(storage) >= 300, 'the copy stops short of the reserve')
  assert.doesNotThrow(() => storage.setItem('diary-v1', diary('z'.repeat(1_100))), 'a normal save still fits')
})

test('the ring trims its own oldest copies, never the app data', () => {
  const limit = 2_600
  const storage = new FakeStorage({ limit })
  const vault = createVault({ appId: 'diary', storage, quota: limit, reserve: 200, keep: 5 })
  for (let index = 0; index < 6; index += 1) {
    const state = diary(`entry ${index} ${'x'.repeat(300)}`)
    storage.setItem('diary-v1', state)
    assert.doesNotThrow(() => vault.snapshot())
    assert.equal(storage.getItem('diary-v1'), state, 'the live state is untouched')
    assert.ok(limit - used(storage) >= 200, `room left after pass ${index}`)
  }
  assert.ok(vault.snapshots().length >= 1)
  assert.match(storage.getItem(`${VAULT_PREFIX}diary:snapshots`), /entry 5/)
})

test('a crowded device drops its own snapshots before refusing a restore', () => {
  const limit = 5_000
  const storage = new FakeStorage({ limit })
  const vault = createVault({ appId: 'diary', storage, quota: limit, reserve: 500, keep: 4, maxBytes: 4_000 })
  for (let index = 0; index < 4; index += 1) {
    storage.setItem('diary-v1', diary(`v${index} ${'x'.repeat(900)}`))
    vault.snapshot()
  }
  const before = vault.snapshots().length
  assert.ok(before >= 1)

  const source = new FakeStorage({ seed: { 'diary-v1': diary('y'.repeat(3_000)) } })
  const backup = createVault({ appId: 'diary', storage: source }).exportText()
  assert.doesNotThrow(() => vault.importText(backup), 'the user data wins over the copies')
  assert.equal(storage.getItem('diary-v1'), diary('y'.repeat(3_000)))
  assert.ok(vault.snapshots().length < before, 'old copies made way')
  assert.ok(used(storage) <= limit)
})

test('a keeper writes at most one automatic snapshot per gap', () => {
  const storage = new FakeStorage({ seed: { 'diary-v1': diary('a') } })
  let clock = 1_000
  const keeper = createSnapshotKeeper({ appId: 'diary', storage, gap: 60_000, now: () => clock })

  keeper.snapshot()
  storage.setItem('diary-v1', diary('b'))
  clock += 30_000
  assert.equal(keeper.snapshot(), null, 'a change inside the gap keeps the ring as it is')
  assert.equal(keeper.list().length, 1)

  clock += 30_000
  keeper.snapshot()
  assert.equal(keeper.list().length, 2)
})

test('a forced snapshot ignores the gap, so a restore can keep what it replaces', () => {
  const storage = new FakeStorage({ seed: { 'diary-v1': diary('before') } })
  let clock = 5_000
  const keeper = createSnapshotKeeper({ appId: 'diary', storage, now: () => clock })

  keeper.snapshot()
  storage.setItem('diary-v1', diary('after'))
  clock += 1_000
  keeper.snapshot({ force: true })
  assert.equal(keeper.list().length, 2)

  // Newest first: the forced copy of "after" is 0, the earlier good state is 1.
  keeper.restore(1)
  assert.equal(storage.getItem('diary-v1'), diary('before'))
})

test('a keeper ignores states that hold no app data', () => {
  const storage = new FakeStorage({ seed: { 'censorislabs-theme': 'ocean' } })
  let clock = 1_000
  const keeper = createSnapshotKeeper({
    appId: 'ledger',
    storage,
    now: () => (clock += 1_000),
    hasData: (data) => 'ledger-v1' in data,
  })

  assert.equal(keeper.snapshot({ force: true }), null, 'a theme-only state is not worth a copy')
  assert.equal(keeper.list().length, 0)
  assert.equal(storage.getItem(`${VAULT_PREFIX}ledger:snapshots`), null)

  storage.setItem('ledger-v1', diary('first'))
  clock += 60_000
  assert.ok(keeper.snapshot(), 'a state with the app data is copied')
  assert.equal(keeper.list().length, 1)
})

test('copies that predate the app data are hidden and refuse to restore', () => {
  const storage = new FakeStorage({ seed: { 'ledger-v1': diary('live'), 'ledger-theme': 'dark' } })
  const stale = { at: 1, bytes: 2, keys: 1, hash: 'x', data: { 'ledger-theme': 'dark' } }
  const good = { at: 2, bytes: 3, keys: 1, hash: 'y', data: { 'ledger-v1': diary('old') } }
  storage.setItem(`${VAULT_PREFIX}ledger:snapshots`, JSON.stringify([stale, good]))
  const keeper = createSnapshotKeeper({ appId: 'ledger', storage, hasData: (data) => 'ledger-v1' in data })

  const listed = keeper.list()
  assert.equal(listed.length, 1, 'the copy with no app data is not offered')
  assert.equal(listed[0].index, 1, 'the ring position is kept, so Restore targets the right copy')
  assert.throws(() => keeper.restore(0), /before this app had any data/)
  assert.equal(storage.getItem('ledger-v1'), diary('live'), 'a refused restore changes nothing')

  keeper.restore(1)
  assert.equal(storage.getItem('ledger-v1'), diary('old'))
})

test('a keeper describes each copy for the Restore list', () => {
  const storage = new FakeStorage({ seed: { 'ledger-v1': diary('a') } })
  const keeper = createSnapshotKeeper({
    appId: 'ledger',
    storage,
    now: () => 1_000,
    describe: (data) => (data['ledger-v1'].includes('"a"') ? '1 entry' : 'empty'),
    warn: (data) => ('ledger-pin' in data ? '' : 'no lock'),
  })

  keeper.snapshot()
  const [entry] = keeper.list()
  assert.equal(entry.summary, '1 entry')
  assert.equal(entry.warning, 'no lock')
})
