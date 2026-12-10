import test from 'node:test'
import assert from 'node:assert/strict'
import { EXTRA_FOODS } from '../src/data/foods-extra.js'
import { MORE_FOODS } from '../src/data/foods-more.js'
import { ALL_FOODS, FOODS, FOOD_CATEGORIES } from '../src/data/foods.js'

const VALID_TAGS = new Set(['v', 'vg', 'hp', 'lc', 'gf', 'in', 'q', 'drink'])
const CATEGORIES = new Set(FOOD_CATEGORIES)

function validatePack(foods, label) {
  const ids = new Set()
  const names = new Set()

  for (const food of foods) {
    assert.match(food.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `invalid id: ${food.id}`)
    assert.ok(!ids.has(food.id), `duplicate id in ${label}: ${food.id}`)
    ids.add(food.id)
    assert.ok(!names.has(food.name), `duplicate name in ${label}: ${food.name}`)
    names.add(food.name)

    assert.ok(food.name.trim().length > 0, `missing name: ${food.id}`)
    assert.ok(CATEGORIES.has(food.cat), `unknown category for ${food.name}: ${food.cat}`)
    assert.equal(food.per, 100, `per-100 base changed for ${food.name}`)
    assert.ok(food.tags.length > 0, `missing diet tags for ${food.name}`)
    for (const tag of food.tags) assert.ok(VALID_TAGS.has(tag), `unknown tag "${tag}" on ${food.name}`)

    for (const key of ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'na']) {
      assert.ok(Number.isFinite(food[key]) && food[key] >= 0, `${key} is invalid on ${food.name}`)
    }
    assert.ok(food.kcal <= 900, `calorie value too high on ${food.name}: ${food.kcal}`)
    assert.ok(food.na <= 6000, `sodium value too high on ${food.name}: ${food.na} mg`)
    assert.ok(food.p + food.c + food.f <= 100.5, `macros exceed 100 g on ${food.name}`)
    assert.ok(food.sug <= food.c + 0.15, `sugar exceeds carbs on ${food.name}`)
    assert.ok(food.fib <= food.c + 0.15, `fibre exceeds carbs on ${food.name}`)

    // Atwater energy can differ from label energy because of fibre, water of
    // hydration and rounding. Flag only differences that cannot be explained
    // by those normal effects.
    const atwater = food.p * 4 + food.c * 4 + food.f * 9
    const tolerance = Math.max(35, food.kcal * 0.3)
    assert.ok(
      Math.abs(atwater - food.kcal) <= tolerance,
      `${food.name} energy is inconsistent: ${food.kcal} kcal vs ${Math.round(atwater)} kcal from macros`,
    )

    assert.ok(Number.isFinite(food.serving?.g) && food.serving.g >= 1 && food.serving.g <= 500, `invalid serving weight on ${food.name}`)
    assert.ok(food.serving?.label?.trim().length > 0, `missing serving label on ${food.name}`)

    const servingLabel = food.serving.label.toLowerCase()
    const isDrink = food.tags.includes('drink')
    if (isDrink) assert.match(servingLabel, /\bml\b/, `drink must use ml in its serving label: ${food.name}`)
    else assert.doesNotMatch(servingLabel, /\bml\b/, `non-drink must use g in its serving label: ${food.name}`)

    const labelAmount = Number(servingLabel.match(/(\d+(?:\.\d+)?)\s*(?:g|ml)\b/)?.[1])
    assert.equal(labelAmount, food.serving.g, `serving label and grams disagree on ${food.name}`)
  }
}

test('the first extra pack has 106 complete rows', () => {
  assert.equal(EXTRA_FOODS.length, 106)
  validatePack(EXTRA_FOODS, 'EXTRA_FOODS')
})

test('the wider food pack is complete and internally consistent', () => {
  assert.equal(MORE_FOODS.length, 94)
  validatePack(MORE_FOODS, 'MORE_FOODS')
})

test('the whole database has no duplicate ids and adds up', () => {
  assert.equal(ALL_FOODS.length, FOODS.length + EXTRA_FOODS.length + MORE_FOODS.length)
  const ids = new Set()
  for (const food of ALL_FOODS) {
    assert.ok(!ids.has(food.id), `duplicate id across the whole database: ${food.id}`)
    ids.add(food.id)
  }
})
