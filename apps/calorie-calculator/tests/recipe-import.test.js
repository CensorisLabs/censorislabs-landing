import test from 'node:test'
import assert from 'node:assert/strict'

const { parseIngredientLine, parseRecipeText, suggestFood } = await import('../src/lib/recipe-import.js')
const { FOODS } = await import('../src/data/foods.js')

const line = text => parseIngredientLine(text, FOODS)

test('reads grams and cups against the food database', () => {
  const paneer = line('250 g paneer, cubed')
  assert.equal(paneer.foodId, 'paneer')
  assert.equal(paneer.grams, 250)
  assert.equal(paneer.matched, true)

  const rice = line('1 cup white rice')
  assert.equal(rice.foodId, 'rice-white')
  assert.equal(rice.grams, 200)
})

test('reads fractions, spoons and word numbers', () => {
  const curd = line('½ cup curd')
  assert.equal(curd.foodId, 'curd')
  assert.equal(curd.grams, 100)

  const ghee = line('two tbsp ghee')
  assert.equal(ghee.foodId, 'ghee')
  assert.equal(ghee.grams, 30)

  const half = line('1/2 tsp butter')
  assert.equal(half.foodId, 'butter')
  assert.equal(half.grams, 3)
})

test('counts pieces by the food serving', () => {
  const eggs = line('2 eggs')
  assert.equal(eggs.foodId, 'egg-boiled')
  assert.equal(eggs.grams, 100)
})

test('averages a range of quantities', () => {
  const oil = line('1-2 tbsp olive oil')
  assert.equal(oil.foodId, 'olive-oil')
  assert.equal(oil.grams, 23)
})

test('prefers the plain ingredient over a dish', () => {
  assert.equal(suggestFood('paneer', FOODS).id, 'paneer')
  assert.equal(suggestFood('chicken', FOODS).id, 'chicken-breast')
  assert.equal(suggestFood('tomato', FOODS).id, 'tomato')
  assert.equal(suggestFood('milk', FOODS).id, 'milk-toned')
})

test('parses a whole pasted recipe', () => {
  const text = [
    'Paneer Bhurji',
    'Serves 2',
    '20 minutes',
    '250 g paneer',
    '1 cup tomato, chopped',
    '1 medium onion, finely chopped',
    '2 tsp ghee',
    'For the garnish:',
    '1 tsp magic masala',
  ].join('\n')

  const recipe = parseRecipeText(text, { foods: FOODS })
  assert.equal(recipe.name, 'Paneer Bhurji')
  assert.equal(recipe.servings, 2)
  assert.equal(recipe.minutes, 20)
  assert.equal(recipe.totalLines, 5)
  assert.equal(recipe.matchedCount, 4)
  assert.deepEqual(recipe.unmatched, ['1 tsp magic masala'])
  assert.deepEqual(recipe.items.map(item => item.foodId).sort(), ['ghee', 'onion', 'paneer', 'tomato'].sort())
  assert.ok(recipe.items.every(item => item.g > 0))
})

test('merges the same food written twice and never invents an item', () => {
  const recipe = parseRecipeText('100 g paneer\n100 g paneer\n1 tsp unknown spice mix', { foods: FOODS })
  const paneer = recipe.items.filter(item => item.foodId === 'paneer')
  assert.equal(paneer.length, 1)
  assert.equal(paneer[0].g, 200)
  assert.ok(!recipe.items.some(item => item.foodId === null))
  assert.equal(recipe.matchedCount, 2)
})

test('ignores notes and keeps an empty paste empty', () => {
  assert.equal(line('Salt to taste'), null)
  assert.equal(line('Serve hot.'), null)
  const empty = parseRecipeText('', { foods: FOODS })
  assert.equal(empty.items.length, 0)
  assert.equal(empty.name, '')
  assert.equal(empty.servings, 1)
})
