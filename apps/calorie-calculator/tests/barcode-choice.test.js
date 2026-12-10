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

const { foodList } = await import('../src/lib/store.js')
const { foodsByCode } = await import('../src/lib/food-audit.js')

test('foodsByCode returns every food sharing a code', () => {
  const shared = [
    { id: 'a', name: 'Food A', code: '1234567890123' },
    { id: 'b', name: 'Food B', code: '1234567890123' },
    { id: 'c', name: 'Food C', code: '9999999999999' },
  ]
  const matches = foodsByCode('1234567890123', shared)
  assert.equal(matches.length, 2)
  assert.deepEqual(matches.map(food => food.id), ['a', 'b'])
})

test('foodsByCode finds a single built-in food by its code', () => {
  const food = foodList().find(item => String(item.code || '').trim())
  assert.ok(food)
  const matches = foodsByCode(food.code, foodList())
  assert.ok(matches.some(item => item.id === food.id))
})

test('foodsByCode returns an empty list for unknown or blank codes', () => {
  assert.deepEqual(foodsByCode('0000000000000', foodList()), [])
  assert.deepEqual(foodsByCode('', foodList()), [])
  assert.deepEqual(foodsByCode(null, foodList()), [])
})
