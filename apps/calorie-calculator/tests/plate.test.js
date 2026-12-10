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

const { plateTotals, plateItemKcal } = await import('../src/lib/plate.js')
const { addPlate, getDay, todayKey } = await import('../src/lib/store.js')

const foods = {
  paneer: { id: 'paneer', name: 'Paneer', kcal: 265, p: 18, c: 3.4, f: 21, fib: 0, tags: [] },
  tomato: { id: 'tomato', name: 'Tomato', kcal: 18, p: 0.9, c: 3.9, f: 0.2, fib: 1.2, tags: [] },
  milk: { id: 'milk', name: 'Milk', kcal: 61, p: 3.2, c: 4.8, f: 3.3, fib: 0, tags: ['drink'], serving: { g: 250, label: '1 glass (250 ml)' } },
}
const lookup = id => foods[id] || null

test('plate totals sum each food by its own grams', () => {
  const totals = plateTotals([
    { foodId: 'paneer', grams: 100 },
    { foodId: 'tomato', grams: 50 },
  ], lookup)
  assert.equal(totals.kcal, 274)
  assert.equal(totals.p, 18.5)
  assert.equal(totals.c, 5.4)
  assert.equal(totals.f, 21.1)
  assert.equal(totals.grams, 150)
})

test('an empty plate is all zeros', () => {
  assert.deepEqual(plateTotals([], lookup), { kcal: 0, p: 0, c: 0, f: 0, fib: 0, grams: 0 })
  assert.deepEqual(plateTotals(), { kcal: 0, p: 0, c: 0, f: 0, fib: 0, grams: 0 })
})

test('unknown foods and bad amounts are skipped, not counted as food', () => {
  const totals = plateTotals([
    { foodId: 'missing', grams: 100 },
    { foodId: 'paneer', grams: 0 },
    { foodId: 'paneer', grams: -20 },
    { foodId: 'paneer', grams: 'abc' },
    { foodId: 'tomato', grams: 100 },
  ], lookup)
  assert.equal(totals.kcal, 18)
  assert.equal(totals.grams, 100)
})

test('plateItemKcal rounds one row', () => {
  assert.equal(plateItemKcal(foods.paneer, 150), 398)
  assert.equal(plateItemKcal(foods.tomato, 0), 0)
  assert.equal(plateItemKcal(null, 100), 0)
})

test('addPlate logs every known food into the chosen meal once', () => {
  const date = todayKey()
  const added = addPlate(date, 'lunch', [
    { foodId: 'paneer', grams: 120 },
    { foodId: 'tomato', grams: 60 },
    { foodId: 'missing-food', grams: 50 },
  ])
  assert.equal(added, 2)
  const lunch = getDay(date).meals.lunch
  assert.equal(lunch.length, 2)
  assert.equal(lunch[0].foodId, 'paneer')
  assert.equal(lunch[0].grams, 120)
  assert.equal(lunch[1].portionLabel, '60 g')
})

test('addPlate reports nothing added for an empty or unknown plate', () => {
  const date = todayKey()
  assert.equal(addPlate(date, 'dinner', []), 0)
  assert.equal(addPlate(date, 'dinner', [{ foodId: 'nope', grams: 100 }]), 0)
  assert.equal(getDay(date, false)?.meals.dinner.length || 0, 0)
})
