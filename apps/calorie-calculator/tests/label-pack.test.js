import test from 'node:test'
import assert from 'node:assert/strict'

const { parseNutritionLabel } = await import('../src/lib/label.js')

const base = `Energy 450 kcal
Protein 9 g
Carbohydrate 60 g
Total fat 20 g
Fibre 5 g
Sugars 12 g
Sodium 400 mg`

test('reads servings per pack after the count', () => {
  const parsed = parseNutritionLabel(`${base}\nServing size 30 g\nServings per pack 4`, { servingGrams: 30 })
  assert.equal(parsed.servingsPerPack, 4)
  assert.equal(parsed.perPack.kcal, parsed.perServing.kcal * 4)
})

test('reads servings per pack before the count', () => {
  const parsed = parseNutritionLabel(`${base}\nServing size 30 g\n4 servings per pack`, { servingGrams: 30 })
  assert.equal(parsed.servingsPerPack, 4)
})

test('reads servings from pack-contains and makes phrasing', () => {
  assert.equal(parseNutritionLabel(`${base}\nServing size 30 g\nPack contains 2 servings`).servingsPerPack, 2)
  assert.equal(parseNutritionLabel(`${base}\nServing size 30 g\nMakes 6 servings`).servingsPerPack, 6)
})

test('returns null when no pack size is stated', () => {
  assert.equal(parseNutritionLabel(`${base}\nServing size 30 g`).servingsPerPack, null)
  assert.equal(parseNutritionLabel(`${base}\nServing size 30 g\nServings per pack: abc`).servingsPerPack, null)
})

test('reads drained weight', () => {
  assert.equal(parseNutritionLabel(`${base}\nDrained weight 120 g`).drainedWeightGrams, 120)
  assert.equal(parseNutritionLabel(`${base}\nNet drained weight 80 ml`).drainedWeightGrams, 80)
  assert.equal(parseNutritionLabel(base).drainedWeightGrams, null)
})
