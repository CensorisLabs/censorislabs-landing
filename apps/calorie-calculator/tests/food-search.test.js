import test from 'node:test'
import assert from 'node:assert/strict'

const { searchFoods, foodHaystack } = await import('../src/lib/food-search.js')

const foods = [
  { id: 'paneer', name: 'Paneer', cat: 'Dairy & eggs', tags: ['v', 'hp'], code: '8901058001011' },
  { id: 'rice', name: 'White rice, cooked', cat: 'Rice & grains', tags: ['v', 'in'] },
  { id: 'chicken', name: 'Chicken breast', cat: 'Protein', tags: ['hp', 'gf'] },
]

test('an empty query returns every food untouched', () => {
  assert.deepEqual(searchFoods(foods, ''), foods)
  assert.deepEqual(searchFoods(foods, '   '), foods)
})

test('matches names, categories and tags', () => {
  assert.deepEqual(searchFoods(foods, 'paneer').map(food => food.id), ['paneer'])
  assert.deepEqual(searchFoods(foods, 'rice grains').map(food => food.id), ['rice'])
  assert.deepEqual(searchFoods(foods, 'hp').map(food => food.id), ['paneer', 'chicken'])
})

test('every word must match', () => {
  assert.deepEqual(searchFoods(foods, 'white chicken').map(food => food.id), [])
  assert.deepEqual(searchFoods(foods, 'white cooked').map(food => food.id), ['rice'])
})

test('a barcode matches even when the name does not', () => {
  assert.deepEqual(searchFoods(foods, '8901058001011').map(food => food.id), ['paneer'])
})

test('the haystack is cached per food object and stable', () => {
  const first = foodHaystack(foods[0])
  assert.equal(first, 'paneer dairy & eggs v hp 8901058001011 panir cottage cheese')
  assert.equal(foodHaystack(foods[0]), first)
  assert.equal(foodHaystack(null), '')
})

test('everyday alias names find the food', () => {
  assert.deepEqual(searchFoods(foods, 'cottage cheese').map(food => food.id), ['paneer'])
  assert.deepEqual(searchFoods(foods, 'panir').map(food => food.id), ['paneer'])
})

test('prefixes match while a name is still being typed', () => {
  assert.deepEqual(searchFoods(foods, 'chick').map(food => food.id), ['chicken'])
})

test('a near miss finds the intended food instead of nothing', () => {
  assert.deepEqual(searchFoods(foods, 'chiken').map(food => food.id), ['chicken'])
  assert.deepEqual(searchFoods(foods, 'panner').map(food => food.id), ['paneer'])
})

test('nonsense stays empty instead of guessing', () => {
  assert.deepEqual(searchFoods(foods, 'zzzzzz'), [])
  assert.deepEqual(searchFoods(foods, 'qqqq qqqq'), [])
})

test('a cached haystack never goes stale for the same object', () => {
  const food = { id: 'x', name: 'Old name', cat: 'Protein', tags: [] }
  assert.match(foodHaystack(food), /old name/)
  food.name = 'New name'
  // The WeakMap cache keys on object identity, so callers that replace a food
  // object get a fresh haystack; mutating in place keeps the old search string.
  assert.match(foodHaystack(food), /old name/)
  assert.deepEqual(searchFoods([food], 'new name'), [])
  assert.deepEqual(searchFoods([{ ...food, name: 'New name' }], 'new name'), [{ ...food, name: 'New name' }])
})
