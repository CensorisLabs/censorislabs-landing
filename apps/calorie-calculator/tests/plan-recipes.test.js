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
  addRecipeToPlan,
  removePlanRecipe,
  removePlanItem,
  setPlanItem,
  addPlanToDay,
  getProfile,
  getDay,
  planTotals,
  groceryFor,
} = await import('../src/lib/store.js')

const recipe = {
  id: 'plan-paneer',
  name: 'Paneer bhurji',
  servings: 2,
  minutes: 10,
  items: [
    { foodId: 'paneer', g: 200 },
    { foodId: 'tomato', g: 100 },
  ],
  steps: [],
  tags: [],
  custom: true,
}

const planFor = date => getProfile().plan[date] || {}

test('adds a recipe scaled to the servings asked for', () => {
  const date = '2026-04-06'
  const added = addRecipeToPlan(date, 'dinner', recipe, { servings: 1 })
  assert.equal(added, 2)
  const items = planFor(date).dinner
  assert.deepEqual(
    items.map(item => [item.foodId, item.grams, item.recipeId, item.recipeName]),
    [['paneer', 100, 'plan-paneer', 'Paneer bhurji'], ['tomato', 50, 'plan-paneer', 'Paneer bhurji']],
  )
  // 200 g paneer at 265/100 g plus 50 g tomato at 18/100 g.
  assert.equal(planTotals(planFor(date)).kcal, 274)
  assert.equal(groceryFor(date, 1).find(item => item.foodId === 'paneer').grams, 100)
})

test('repeats add into the same group and logs the plan to the diary', () => {
  const date = '2026-04-07'
  addRecipeToPlan(date, 'lunch', recipe, { servings: 1 })
  addRecipeToPlan(date, 'lunch', recipe, { servings: 1 })
  const paneer = planFor(date).lunch.filter(item => item.foodId === 'paneer')
  assert.equal(paneer.length, 1)
  assert.equal(paneer[0].grams, 200)

  const added = addPlanToDay(date)
  assert.equal(added, 2)
  assert.equal(getDay(date).meals.lunch.length, 2)
})

test('removes a planned recipe as a block', () => {
  const date = '2026-04-08'
  addRecipeToPlan(date, 'dinner', recipe, { servings: 2 })
  const removed = removePlanRecipe(date, 'dinner', 'plan-paneer')
  assert.equal(removed, 2)
  assert.equal(planFor(date).dinner.length, 0)
})

test('a manual food never replaces or deletes the recipe rows', () => {
  const date = '2026-04-09'
  addRecipeToPlan(date, 'dinner', recipe, { servings: 2 })
  setPlanItem(date, 'dinner', 'paneer', 50)
  const rows = planFor(date).dinner.filter(item => item.foodId === 'paneer')
  assert.equal(rows.length, 2)
  assert.equal(rows.filter(item => item.recipeId === 'plan-paneer').length, 1)

  removePlanItem(date, 'dinner', 'paneer')
  const after = planFor(date).dinner.filter(item => item.foodId === 'paneer')
  assert.equal(after.length, 1)
  assert.equal(after[0].recipeId, 'plan-paneer')
})

test('ignores an unknown meal or a recipe with no known ingredients', () => {
  const date = '2026-04-10'
  assert.equal(addRecipeToPlan(date, 'brunch', recipe), 0)
  assert.equal(addRecipeToPlan(date, 'lunch', { id: 'missing', name: 'Missing', servings: 1, items: [{ foodId: 'not-a-food', g: 100 }] }), 0)
  // The day may exist with empty meals, but no row is invented for it.
  assert.deepEqual(planFor(date).lunch, [])
  assert.deepEqual(planFor(date).dinner, [])
})
