import test from 'node:test'
import assert from 'node:assert/strict'

const { scaleRecipe, filterRecipes, recipeTagList, cookSheet, stepList } = await import('../src/lib/cook.js')

const recipes = [
  {
    id: 'paneer-quick',
    name: 'Paneer bhurji bowl',
    servings: 2,
    minutes: 12,
    tags: ['vegetarian', 'high protein'],
    items: [{ foodId: 'paneer', g: 200 }, { foodId: 'tomato', g: 100 }],
    steps: ['Crumble the paneer.', 'Sauté tomato, then fold in paneer.'],
  },
  {
    id: 'chicken-slow',
    name: 'Sunday chicken curry',
    servings: 4,
    minutes: 50,
    tags: ['high protein'],
    items: [{ foodId: 'chicken-breast', g: 600 }],
    steps: [],
  },
]

test('scaleRecipe halves, doubles and rounds to whole grams', () => {
  const half = scaleRecipe(recipes[0], 1)
  assert.equal(half.factor, 0.5)
  assert.deepEqual(half.items, [{ foodId: 'paneer', g: 100 }, { foodId: 'tomato', g: 50 }])
  assert.equal(half.grams, 150)

  const double = scaleRecipe(recipes[0], 4)
  assert.equal(double.factor, 2)
  assert.equal(double.items[0].g, 400)
  assert.equal(double.grams, 600)
})

test('scaleRecipe never leaves an ingredient at zero grams', () => {
  const tiny = scaleRecipe(recipes[1], 0.5)
  assert.equal(tiny.servings, 0.5)
  assert.ok(tiny.items.every(item => item.g >= 1))
})

test('scaleRecipe falls back to the recipe servings and ignores bad input', () => {
  assert.equal(scaleRecipe(recipes[0]).servings, 2)
  assert.equal(scaleRecipe(recipes[0], 'abc').servings, 2)
  assert.equal(scaleRecipe(recipes[0], -3).servings, 0.5)
})

test('filterRecipes matches every search word across name, tags and method', () => {
  assert.deepEqual(filterRecipes(recipes, { query: 'paneer quick' }).map(item => item.id), [])
  assert.deepEqual(filterRecipes(recipes, { query: 'paneer crumble' }).map(item => item.id), ['paneer-quick'])
  assert.deepEqual(filterRecipes(recipes, { query: 'high protein' }).map(item => item.id), ['paneer-quick', 'chicken-slow'])
})

test('filterRecipes also searches ingredient names when a resolver is given', () => {
  const names = { paneer: 'Paneer', tomato: 'Tomato', 'chicken-breast': 'Chicken breast' }
  const found = filterRecipes(recipes, { query: 'tomato', nameFor: id => names[id] })
  assert.deepEqual(found.map(item => item.id), ['paneer-quick'])
})

test('filterRecipes honours style and time filters', () => {
  assert.deepEqual(filterRecipes(recipes, { tag: 'vegetarian' }).map(item => item.id), ['paneer-quick'])
  assert.deepEqual(filterRecipes(recipes, { maxMinutes: 15 }).map(item => item.id), ['paneer-quick'])
  assert.deepEqual(filterRecipes(recipes, { tag: 'all', maxMinutes: 0 }).length, 2)
})

test('recipeTagList returns unique sorted styles', () => {
  assert.deepEqual(recipeTagList(recipes), ['high protein', 'vegetarian'])
})

test('stepList trims and drops empty steps', () => {
  assert.deepEqual(stepList({ steps: ['  Boil  ', '', 'Serve'] }), ['Boil', 'Serve'])
  assert.deepEqual(stepList({}), [])
})

test('cookSheet prints scaled ingredients and numbered method', () => {
  const text = cookSheet(recipes[0], 1, id => (id === 'paneer' ? 'Paneer' : 'Tomato'))
  assert.match(text, /^Paneer bhurji bowl/)
  assert.match(text, /1 serving · 12 min/)
  assert.match(text, /- Paneer — 100 g/)
  assert.match(text, /- Tomato — 50 g/)
  assert.match(text, /1\. Crumble the paneer\./)
  assert.match(text, /2\. Sauté tomato, then fold in paneer\./)
})

test('cookSheet states plainly when a recipe has no method', () => {
  assert.match(cookSheet(recipes[1], 4, () => 'Chicken breast'), /No method saved for this recipe\./)
})
