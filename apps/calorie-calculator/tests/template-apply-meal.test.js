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

const { saveTemplate, applyTemplate, getDay, todayKey, findFood, addFood } = await import('../src/lib/store.js')

test('applyTemplate can target a different meal', () => {
  const date = todayKey()
  addFood(date, 'breakfast', findFood('paneer'), 100)
  const template = saveTemplate('Paneer breakfast', 'breakfast', getDay(date).meals.breakfast)
  const added = applyTemplate(template.id, date, 'dinner')
  assert.ok(added > 0)
  assert.equal(getDay(date).meals.dinner.length, 1)
  assert.equal(getDay(date).meals.breakfast.length, 1)
})
