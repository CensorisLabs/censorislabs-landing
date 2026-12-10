import test from 'node:test'
import assert from 'node:assert/strict'

// store.js reads localStorage when it loads. Keep the domain tests independent
// of a browser by providing the tiny storage surface it uses.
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
  addRecipe,
  findFood,
  foodList,
  getDay,
  makeEntry,
  recipeTotals,
  saveCustomFood,
} = await import('../src/lib/store.js')

test('food entries keep the gram or millilitre amount and scale per-100 nutrition', () => {
  const milk = findFood('almond-milk')
  const milkEntry = makeEntry(milk, 123)

  assert.equal(milkEntry.grams, 123)
  assert.equal(milkEntry.portionLabel, '123 ml')
  assert.equal(milkEntry.liquid, true)
  assert.equal(milkEntry.nutrients.kcal, 30)

  const oats = findFood('oats')
  const oatsEntry = makeEntry(oats, 40)

  assert.equal(oatsEntry.grams, 40)
  assert.equal(oatsEntry.portionLabel, '40 g')
  assert.equal(oatsEntry.liquid, false)
  assert.equal(oatsEntry.nutrients.kcal, 156)

  const date = '2099-01-01'
  addFood(date, 'breakfast', milk, 123)
  const saved = getDay(date, false).meals.breakfast.at(-1)

  assert.equal(saved.grams, 123)
  assert.equal(saved.portionLabel, '123 ml')
  assert.equal(saved.nutrients.kcal, 30)
})

test('liquid reference rows are logged in millilitres', () => {
  for (const id of ['coconut-milk', 'stock']) {
    const entry = makeEntry(findFood(id), 100)
    assert.equal(entry.liquid, true, `${id} should be liquid`)
    assert.equal(entry.portionLabel, '100 ml', `${id} should log in ml`)
  }
})

test('recipe logging uses the eaten gram amount and scales the whole recipe', () => {
  const recipe = {
    id: 'test-recipe-grams',
    name: 'Test oats and milk bowl',
    servings: 2,
    items: [
      { foodId: 'oats', g: 100 },
      { foodId: 'almond-milk', g: 250 },
    ],
  }

  const totals = recipeTotals(recipe)
  assert.equal(totals.grams, 350)
  assert.equal(totals.total.kcal, 449)

  const date = '2099-01-02'
  const eaten = addRecipe(date, 'lunch', recipe, 150)
  assert.equal(eaten.grams, 150)
  assert.equal(eaten.portionLabel, '150 g')
  assert.equal(eaten.nutrients.kcal, 192)

  // With no amount supplied, the UI default is one gram-serving of the recipe.
  const defaultServing = addRecipe(date, 'dinner', recipe)
  assert.equal(defaultServing.grams, 175)
  assert.equal(defaultServing.portionLabel, '175 g')
  assert.equal(defaultServing.nutrients.kcal, 225)
})

test('custom foods are created per 100 g/ml and log by grams or millilitres', () => {
  const customFood = {
    id: 'custom-test-spice-mix',
    name: 'Test spice mix',
    cat: 'Oils & sauces',
    tags: ['v'],
    per: 100,
    kcal: 320,
    p: 12,
    c: 40,
    f: 10,
    fib: 4,
    sug: 2,
    na: 600,
    serving: { label: '100 g', g: 100 },
    micros: { ca: 20, fe: 1, vc: 0, va: 0, k: 80, mg: 10 },
    cost: 0,
    custom: true,
  }

  saveCustomFood(customFood)

  const found = findFood(customFood.id)
  assert.equal(found, customFood)
  assert.equal(foodList().filter(food => food.id === customFood.id).length, 1)

  const entry = makeEntry(found, 25)
  assert.equal(entry.grams, 25)
  assert.equal(entry.portionLabel, '25 g')
  assert.equal(entry.nutrients.kcal, 80)
  assert.equal(entry.nutrients.p, 3)

  const customDrink = {
    ...customFood,
    id: 'custom-test-drink',
    name: 'Test drink',
    tags: ['v', 'drink'],
    kcal: 32,
    p: 1,
    c: 5,
    f: 1,
    serving: { label: '100 ml', g: 100 },
  }

  saveCustomFood(customDrink)
  const drinkEntry = makeEntry(findFood(customDrink.id), 250)
  assert.equal(drinkEntry.grams, 250)
  assert.equal(drinkEntry.portionLabel, '250 ml')
  assert.equal(drinkEntry.liquid, true)
  assert.equal(drinkEntry.nutrients.kcal, 80)

  saveCustomFood({ ...customFood, kcal: 330 })
  assert.equal(findFood(customFood.id).kcal, 330)
  assert.equal(foodList().filter(food => food.id === customFood.id).length, 1)
})
