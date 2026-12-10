import test from 'node:test'
import assert from 'node:assert/strict'

const { matchesNutritionFilter } = await import('../src/lib/food-filters.js')

const paneer = { kcal: 265, p: 18, c: 4, f: 20, fib: 0, na: 18, micros: { fe: 0.5 } }
const oats = { kcal: 389, p: 17, c: 66, f: 7, fib: 11, na: 2, micros: { fe: 4.7 } }
const cucumber = { kcal: 15, p: 0.7, c: 3.6, f: 0.1, fib: 0.5, na: 2, micros: { fe: 0.3 } }

test('all keeps everything', () => {
  assert.equal(matchesNutritionFilter(paneer, 'all'), true)
  assert.equal(matchesNutritionFilter(paneer, ''), true)
  assert.equal(matchesNutritionFilter(paneer, null), true)
})

test('high-protein keeps foods with at least 20 g protein', () => {
  assert.equal(matchesNutritionFilter({ ...paneer, p: 22 }, 'high-protein'), true)
  assert.equal(matchesNutritionFilter(paneer, 'high-protein'), false)
})

test('low-calorie keeps foods at most 100 kcal', () => {
  assert.equal(matchesNutritionFilter(cucumber, 'low-calorie'), true)
  assert.equal(matchesNutritionFilter(paneer, 'low-calorie'), false)
})

test('high-fibre keeps foods with at least 5 g fibre', () => {
  assert.equal(matchesNutritionFilter(oats, 'high-fibre'), true)
  assert.equal(matchesNutritionFilter(paneer, 'high-fibre'), false)
})

test('low-sodium keeps foods at most 100 mg sodium', () => {
  assert.equal(matchesNutritionFilter(oats, 'low-sodium'), true)
  assert.equal(matchesNutritionFilter({ ...paneer, na: 500 }, 'low-sodium'), false)
})

test('high-iron keeps foods with at least 3 mg iron', () => {
  assert.equal(matchesNutritionFilter(oats, 'high-iron'), true)
  assert.equal(matchesNutritionFilter(paneer, 'high-iron'), false)
})

test('unknown filter keeps everything and bad data does not throw', () => {
  assert.equal(matchesNutritionFilter(paneer, 'made-up'), true)
  assert.equal(matchesNutritionFilter(null, 'high-protein'), false)
})
