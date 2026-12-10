import test from 'node:test'
import assert from 'node:assert/strict'

const { COOKED_YIELDS } = await import('../src/data/yields.js')
const { ALL_FOODS } = await import('../src/data/foods.js')
const { yieldFor, cookedFromRaw, rawFromCooked } = await import('../src/lib/cooked.js')

const ids = new Set(ALL_FOODS.map(food => food.id))

test('every yield factor belongs to a real cooked food', () => {
  assert.deepEqual(Object.keys(COOKED_YIELDS).filter(id => !ids.has(id)), [])
})

test('every factor is positive and has a readable raw name', () => {
  for (const [id, info] of Object.entries(COOKED_YIELDS)) {
    assert.ok(info.factor > 0 && Number.isFinite(info.factor), `${id} has a positive factor`)
    assert.ok(info.raw && info.raw.trim(), `${id} names the raw form`)
    assert.ok(info.name && info.name.trim(), `${id} has a label`)
  }
})

test('raw grams convert to cooked grams', () => {
  assert.equal(cookedFromRaw('rice-white', 60), 180)
  assert.equal(cookedFromRaw('pasta', 100), 220)
  assert.equal(cookedFromRaw('chicken-breast', 200), 150)
})

test('cooked grams convert back to raw grams', () => {
  assert.equal(rawFromCooked('rice-white', 180), 60)
  assert.equal(rawFromCooked('chicken-breast', 150), 200)
  assert.equal(rawFromCooked('pasta', 220), 100)
})

test('fractions round to whole grams', () => {
  assert.equal(cookedFromRaw('rice-white', 55.4), 166)
  assert.equal(rawFromCooked('moong-dal-cooked', 137), 55)
})

test('unknown foods and bad amounts are safe', () => {
  assert.equal(cookedFromRaw('banana', 100), 0)
  assert.equal(rawFromCooked('banana', 100), 0)
  assert.equal(cookedFromRaw('rice-white', 0), 0)
  assert.equal(cookedFromRaw('rice-white', -20), 0)
  assert.equal(cookedFromRaw('rice-white', 'abc'), 0)
  assert.equal(rawFromCooked('rice-white', ''), 0)
  assert.equal(yieldFor('banana'), null)
  assert.equal(yieldFor('rice-white').factor, 3)
})
