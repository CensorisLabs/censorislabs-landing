import test from 'node:test'
import assert from 'node:assert/strict'

const { measuresFor, gramsForMeasure, measureCaption, measureName } = await import('../src/lib/measures.js')

const rice = { cat: 'Rice & grains', tags: ['v'], serving: { g: 150, label: '1 katori (150 g)' } }
const milk = { cat: 'Dairy & eggs', tags: ['v', 'drink'], serving: { g: 250, label: '1 glass (250 ml)' } }
const oil = { cat: 'Oils & sauces', tags: ['v'], serving: { g: 10, label: '1 tsp (10 g)' } }
const bread = { cat: 'Bread & bakery', tags: ['v'], serving: { g: 30, label: '1 slice (30 g)' } }
const mystery = { cat: 'Unknown', tags: [], serving: { g: 80, label: '80 g' } }

test('every food offers its own serving first', () => {
  const measures = measuresFor(rice)
  assert.equal(measures[0].id, 'serving')
  assert.equal(measures[0].grams, 150)
  assert.equal(gramsForMeasure(rice, 'serving'), 150)
})

test('cooked rice offers a katori, bowl and cup', () => {
  assert.equal(gramsForMeasure(rice, 'katori'), 150)
  assert.equal(gramsForMeasure(rice, 'bowl'), 250)
  assert.equal(gramsForMeasure(rice, 'cup'), 180)
})

test('drinks do not repeat a glass they already describe as the serving', () => {
  const measures = measuresFor(milk)
  assert.equal(measures.filter(item => item.id === 'glass').length, 1)
  assert.equal(gramsForMeasure(milk, 'glass'), 250)
  assert.equal(gramsForMeasure(milk, 'cup'), 200)
  assert.ok(measures.every(item => item.liquid))
})

test('oils measure in teaspoons and tablespoons', () => {
  assert.equal(gramsForMeasure(oil, 'tsp'), 5)
  assert.equal(gramsForMeasure(oil, 'tbsp'), 15)
  assert.equal(gramsForMeasure(oil, 'katori'), null)
})

test('bread uses its slice weight and offers a piece', () => {
  assert.equal(gramsForMeasure(bread, 'slice'), 30)
  assert.equal(gramsForMeasure(bread, 'piece'), 45)
})

test('an unknown category still returns the serving only', () => {
  const measures = measuresFor(mystery)
  assert.deepEqual(measures.map(item => item.id), ['serving'])
  assert.equal(gramsForMeasure(mystery, 'katori'), null)
})

test('measure ids are unique, grams are whole numbers and names are human', () => {
  for (const food of [rice, milk, oil, bread]) {
    const ids = measuresFor(food).map(item => item.id)
    assert.equal(new Set(ids).size, ids.length)
    assert.ok(measuresFor(food).every(item => Number.isInteger(item.grams) && item.grams >= 1))
  }
  assert.equal(measureName('tbsp'), 'tbsp')
})

test('captions show the conversion in the right unit', () => {
  assert.equal(measureCaption(rice, 'katori'), '1 katori ≈ 150 g')
  assert.equal(measureCaption(milk, 'cup'), '1 cup ≈ 200 ml')
  assert.equal(measureCaption(rice, 'nope'), '')
})

test('missing or empty food input is safe', () => {
  assert.deepEqual(measuresFor(null), [])
  assert.equal(gramsForMeasure(null, 'cup'), null)
})
