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

const {
  addFood,
  findEntry,
  moveEntryToDate,
  getDay,
  todayKey,
  addDays,
  findFood,
} = await import('../src/lib/store.js')

test('an entry can be moved to another day, keeping its meal', () => {
  const from = todayKey()
  const to = addDays(from, 1)
  const food = findFood('paneer')
  const entry = addFood(from, 'lunch', food, 120)
  const name = entry.name
  assert.equal(moveEntryToDate(from, entry.id, to), true)
  assert.equal(findEntry(from, entry.id), null)
  const moved = findEntry(to, entry.id)
  assert.ok(moved)
  assert.equal(moved.meal, 'lunch')
  assert.equal(moved.entry.name, name)
  assert.equal(moved.entry.grams, 120)
})

test('moving to the same day is refused and changes nothing', () => {
  const date = todayKey()
  const food = findFood('paneer')
  const entry = addFood(date, 'breakfast', food, 50)
  const countBefore = getDay(date).meals.breakfast.length
  assert.equal(moveEntryToDate(date, entry.id, date), false)
  assert.equal(getDay(date).meals.breakfast.length, countBefore)
  assert.ok(findEntry(date, entry.id))
})

test('missing entries and bad dates return false', () => {
  assert.equal(moveEntryToDate(todayKey(), 'no-such-entry', addDays(todayKey(), 2)), false)
  assert.equal(moveEntryToDate('', 'x', todayKey()), false)
  assert.equal(moveEntryToDate(todayKey(), 'x', ''), false)
})
