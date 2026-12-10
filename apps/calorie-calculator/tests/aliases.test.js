import test from 'node:test'
import assert from 'node:assert/strict'

const { FOOD_ALIASES } = await import('../src/data/aliases.js')
const { ALL_FOODS } = await import('../src/data/foods.js')

const ids = new Set(ALL_FOODS.map(food => food.id))

test('every alias belongs to a real food', () => {
  const missing = Object.keys(FOOD_ALIASES).filter(id => !ids.has(id))
  assert.deepEqual(missing, [])
})

test('aliases are unique within a food and never blank', () => {
  for (const [id, aliases] of Object.entries(FOOD_ALIASES)) {
    assert.ok(Array.isArray(aliases) && aliases.length, `${id} has aliases`)
    const cleaned = aliases.map(alias => alias.trim().toLowerCase())
    assert.ok(cleaned.every(Boolean), `${id} has no blank alias`)
    assert.equal(new Set(cleaned).size, cleaned.length, `${id} has no duplicate alias`)
  }
})

test('a food is never aliased to its own name', async () => {
  const { foodHaystack } = await import('../src/lib/food-search.js')
  for (const food of ALL_FOODS) {
    const aliases = FOOD_ALIASES[food.id] || []
    const name = String(food.name || '').toLowerCase()
    assert.ok(!aliases.some(alias => alias.toLowerCase() === name), `${food.id} does not alias its own name`)
    assert.match(foodHaystack(food), new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  }
})
