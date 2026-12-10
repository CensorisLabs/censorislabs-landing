import test from 'node:test'
import assert from 'node:assert/strict'

const storage = new Map()
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
  clear: () => storage.clear(),
}
globalThis.window = { dispatchEvent() {} }

const { logicalDateKey, todayKey, dateKey, state } = await import('../src/lib/store.js')

const at = (day, hour, minute = 0) => new Date(2026, 0, day, hour, minute)

test('midnight is the default boundary', () => {
  assert.equal(logicalDateKey(at(2, 2, 30)), '2026-01-02')
  assert.equal(logicalDateKey(at(2, 0, 1), 0), '2026-01-02')
})

test('a 4 am boundary keeps early-morning food on the previous day', () => {
  assert.equal(logicalDateKey(at(2, 0, 1), 4), '2026-01-01')
  assert.equal(logicalDateKey(at(2, 2, 30), 4), '2026-01-01')
  assert.equal(logicalDateKey(at(2, 3, 59), 4), '2026-01-01')
  assert.equal(logicalDateKey(at(2, 4, 0), 4), '2026-01-02')
  assert.equal(logicalDateKey(at(2, 6, 0), 4), '2026-01-02')
})

test('the boundary works across a month change', () => {
  assert.equal(logicalDateKey(new Date(2026, 1, 1, 2, 0), 4), '2026-01-31')
})

test('boundaries outside 0–6 are clamped and junk means midnight', () => {
  assert.equal(logicalDateKey(at(2, 1), -3), '2026-01-02')
  assert.equal(logicalDateKey(at(2, 1), 12), logicalDateKey(at(2, 1), 6))
  assert.equal(logicalDateKey(at(2, 1), 'abc'), '2026-01-02')
})

test('todayKey follows the saved setting', () => {
  assert.equal(state.settings.dayStartHour, 0)
  assert.equal(todayKey(), dateKey(new Date()))

  state.settings.dayStartHour = 4
  assert.equal(todayKey(), logicalDateKey(new Date(), 4))
  state.settings.dayStartHour = 0
})
