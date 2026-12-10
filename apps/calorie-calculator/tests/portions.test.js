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
  addPlate,
  addProfile,
  switchProfile,
  findFood,
  getProfile,
  todayKey,
  update,
  usualPortion,
} = await import('../src/lib/store.js')

const today = todayKey()

test('a food with no history has no usual portion', () => {
  assert.equal(usualPortion('banana'), 0)
  assert.equal(usualPortion('missing-food'), 0)
  assert.equal(usualPortion(''), 0)
})

test('logging a food remembers the amount for the next time', () => {
  update(() => addFood(today, 'breakfast', findFood('banana'), 137, 1, '137 g'))
  assert.equal(usualPortion('banana'), 137)

  const saved = JSON.parse(storage.get('censoris-kcal-v2'))
  const profile = saved.profiles.find(item => item.id === getProfile().id)
  assert.equal(profile.portions.banana, 137)
})

test('the most recent amount wins', () => {
  update(() => addFood(today, 'lunch', findFood('banana'), 90, 1, '90 g'))
  assert.equal(usualPortion('banana'), 90)
})

test('amounts are rounded and only real foods are remembered', () => {
  update(() => addFood(today, 'lunch', findFood('banana'), 74.6, 1, '75 g'))
  assert.equal(usualPortion('banana'), 75)

  const before = usualPortion('banana')
  update(() => addFood(today, 'lunch', { id: '', name: 'Free text', kcal: 100 }, 200, 1, '200 g'))
  assert.equal(usualPortion('banana'), before)
})

test('each profile keeps its own usual portions', () => {
  const first = getProfile()
  const firstAmount = usualPortion('banana')
  const second = addProfile('Other')
  switchProfile(second.id)

  assert.equal(usualPortion('banana'), 0)
  update(() => addFood(today, 'breakfast', findFood('banana'), 210, 1, '210 g'))
  assert.equal(usualPortion('banana'), 210)

  switchProfile(first.id)
  assert.equal(usualPortion('banana'), firstAmount)
})

test('a plate remembers every food it logs', () => {
  update(() => addPlate(today, 'dinner', [
    { foodId: 'paneer', grams: 120 },
    { foodId: 'rice-white', grams: 180 },
  ]))
  assert.equal(usualPortion('paneer'), 120)
  assert.equal(usualPortion('rice-white'), 180)
})

