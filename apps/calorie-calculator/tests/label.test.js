import test from 'node:test'
import assert from 'node:assert/strict'

const { parseNutritionLabel, kcalFromMacros } = await import('../src/lib/label.js')

const per100 = `Nutrition Information
Per 100 g
Energy 450 kcal
Protein 9 g
Carbohydrate 60 g
Total Fat 20 g
Dietary Fibre 5 g
Total Sugars 12 g
Sodium 400 mg`

test('reads a per-100 g label into the food-database shape', () => {
  const result = parseNutritionLabel(per100)
  assert.equal(result.basis, '100g')
  assert.deepEqual(result.per100, { kcal: 450, p: 9, c: 60, f: 20, fib: 5, sug: 12, na: 400 })
  assert.deepEqual(result.missing, [])
  assert.equal(result.kcalComputed, false)
  assert.equal(result.perServing, null)
})

test('converts kilojoules to kilocalories', () => {
  const result = parseNutritionLabel('Per 100 g\nEnergy 1890 kJ\nProtein 9 g\nCarbohydrate 60 g\nFat 20 g')
  assert.equal(result.per100.kcal, 452)
  assert.ok(result.warnings.some(warning => /kJ/.test(warning)))
})

test('scales a per-serving label to 100 g using the serving size', () => {
  const result = parseNutritionLabel('Per serving (30 g)\nEnergy 135 kcal\nProtein 3 g\nCarbohydrate 18 g\nFat 6 g\nSodium 120 mg')
  assert.equal(result.basis, 'serving')
  assert.equal(result.servingGrams, 30)
  assert.deepEqual(result.per100, { kcal: 450, p: 10, c: 60, f: 20, na: 400 })
  assert.equal(result.perServing.kcal, 135)
})

test('asks for a serving size when a per-serving label has none', () => {
  const result = parseNutritionLabel('Per serving\nEnergy 135 kcal\nProtein 3 g')
  assert.equal(result.per100, null)
  assert.ok(result.warnings.some(warning => /serving size/.test(warning)))
  assert.equal(result.perServing.kcal, 135)
})

test('accepts an explicit serving size and converts both ways', () => {
  const result = parseNutritionLabel('Per serving\nEnergy 210 kcal\nProtein 10 g\nCarbohydrate 30 g\nFat 6 g', { servingGrams: 60 })
  assert.equal(result.per100.kcal, 350)
  assert.equal(result.perServing.kcal, 210)
})

test('converts salt to sodium and grams to milligrams', () => {
  const result = parseNutritionLabel('Per 100 g\nEnergy 300 kcal\nProtein 5 g\nCarbohydrate 40 g\nFat 14 g\nSalt 1.2 g')
  assert.equal(result.per100.na, 480)
  const grams = parseNutritionLabel('Per 100 g\nEnergy 300 kcal\nProtein 5 g\nCarbohydrate 40 g\nFat 14 g\nSodium 0.5 g')
  assert.equal(grams.per100.na, 500)
})

test('ignores saturated fat and added sugar when total values exist', () => {
  const result = parseNutritionLabel('Per 100 g\nEnergy 500 kcal\nProtein 8 g\nCarbohydrate 55 g\nTotal Fat 26 g\nSaturated fat 9 g\nTotal sugars 20 g\nAdded sugars 5 g\nFibre 4 g')
  assert.equal(result.per100.f, 26)
  assert.equal(result.per100.sug, 20)
})

test('fills in energy from macros when the label has no calorie line', () => {
  const result = parseNutritionLabel('Per 100 g\nProtein 10 g\nCarbohydrate 20 g\nFat 5 g')
  assert.equal(result.per100.kcal, 165)
  assert.equal(result.kcalComputed, true)
  assert.ok(result.warnings.some(warning => /calculated from the macros/.test(warning)))
  assert.ok(!result.missing.includes('kcal'))
})

test('reports what is missing and warns about an unknown basis', () => {
  const result = parseNutritionLabel('Protein 7 g\nFat 3 g')
  assert.equal(result.basis, 'unknown')
  assert.ok(result.warnings.some(warning => /treated as per 100/.test(warning)))
  assert.ok(result.missing.includes('fib'))
  assert.ok(result.missing.includes('na'))
})

test('reads a decimal comma without splitting the number', () => {
  const result = parseNutritionLabel('Per 100 g\nEnergy 350 kcal\nProtein 12,5 g\nCarbohydrate 40 g\nFat 14 g')
  assert.equal(result.per100.p, 12.5)
})

test('kcalFromMacros uses 4/4/9 and never goes negative', () => {
  assert.equal(kcalFromMacros(10, 20, 5), 165)
  assert.equal(kcalFromMacros(-5, 10, 0), 40)
  assert.equal(kcalFromMacros(), 0)
})
