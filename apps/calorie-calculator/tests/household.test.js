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

const { addProfile, addRecipeToProfile, getProfile, state } = await import('../src/lib/store.js')

const recipe = {
  id: 'household-oats',
  name: 'Household oats',
  servings: 2,
  minutes: 5,
  items: [{ foodId: 'oats', g: 100 }],
  steps: [],
  tags: [],
  custom: true,
}

test('cook once logs one recipe into separate profile diaries', () => {
  const first = getProfile()
  const second = addProfile('Partner')
  const date = '2026-01-20'

  const firstEntry = addRecipeToProfile(first.id, date, 'dinner', recipe, 50)
  const secondEntry = addRecipeToProfile(second.id, date, 'lunch', recipe, 75)

  assert.equal(firstEntry.grams, 50)
  assert.equal(secondEntry.grams, 75)
  assert.equal(state.logs[first.id][date].meals.dinner.length, 1)
  assert.equal(state.logs[first.id][date].meals.lunch.length, 0)
  assert.equal(state.logs[second.id][date].meals.lunch.length, 1)
  assert.equal(state.logs[second.id][date].meals.dinner.length, 0)
  assert.equal(firstEntry.nutrients.kcal, 195)
  assert.equal(secondEntry.nutrients.kcal, 292)
  assert.equal(addRecipeToProfile('missing-profile', date, 'dinner', recipe, 50), null)
})
