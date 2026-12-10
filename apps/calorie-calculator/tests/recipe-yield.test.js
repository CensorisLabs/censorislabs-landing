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
  recipeTotals,
  addRecipe,
  getDay,
  todayKey,
  findFood,
} = await import('../src/lib/store.js')
const { nutrientsForFood } = await import('../src/lib/calc.js')

const recipe = {
  id: 'test-recipe',
  name: 'Test recipe',
  servings: 2,
  items: [{ foodId: 'paneer', g: 200 }],
}
const total = nutrientsForFood(findFood('paneer'), 200)

test('without a cooked weight the raw grams are used', () => {
  const totals = recipeTotals(recipe)
  assert.equal(totals.grams, 200)
  assert.equal(totals.cookedGrams, 0)
  assert.equal(totals.totalGrams, 200)
  assert.equal(totals.servingGrams, 100)
  assert.equal(totals.perServing.kcal, Math.round(total.kcal / 2))
})

test('a cooked weight replaces the total and per-serving grams', () => {
  const totals = recipeTotals({ ...recipe, cookedGrams: 150 })
  assert.equal(totals.grams, 200)
  assert.equal(totals.cookedGrams, 150)
  assert.equal(totals.totalGrams, 150)
  assert.equal(totals.servingGrams, 75)
})

test('cooking changes the portion weight, never the recipe nutrition', () => {
  const raw = recipeTotals(recipe)
  const cooked = recipeTotals({ ...recipe, cookedGrams: 150 })
  assert.equal(cooked.total.kcal, raw.total.kcal)
  assert.equal(cooked.perServing.kcal, raw.perServing.kcal)
  assert.equal(cooked.perServing.p, raw.perServing.p)
})

test('logging a serving uses the cooked weight by default', () => {
  addRecipe(todayKey(), 'lunch', { ...recipe, cookedGrams: 150 })
  const entry = getDay(todayKey()).meals.lunch.at(-1)
  assert.equal(entry.grams, 75)
  assert.equal(entry.nutrients.kcal, Math.round(total.kcal / 2))
})

test('logging the whole cooked dish keeps the full nutrition', () => {
  addRecipe(todayKey(), 'dinner', { ...recipe, cookedGrams: 150 }, 150)
  const entry = getDay(todayKey()).meals.dinner.at(-1)
  assert.equal(entry.grams, 150)
  assert.equal(entry.nutrients.kcal, Math.round(total.kcal))
})

test('a missing, zero or junk cooked weight falls back to raw', () => {
  for (const value of [undefined, 0, -50, 'abc']) {
    const totals = recipeTotals({ ...recipe, cookedGrams: value })
    assert.equal(totals.totalGrams, 200)
    assert.equal(totals.servingGrams, 100)
  }
})
