import test from 'node:test'
import assert from 'node:assert/strict'

const storage = new Map()
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
  clear: () => storage.clear(),
}
globalThis.window = { dispatchEvent() {} }

const {
  addProfile,
  switchProfile,
  getProfile,
  customMeasures,
  saveMeasure,
  deleteMeasure,
  update,
} = await import('../src/lib/store.js')

test('a food starts with no custom measures', () => {
  assert.deepEqual(customMeasures('rice-white'), [])
  assert.deepEqual(customMeasures(''), [])
})

test('a saved measure is trimmed, rounded and readable back', () => {
  assert.equal(saveMeasure('rice-white', { name: '  katori  ', grams: 180.4 }), true)
  const measures = customMeasures('rice-white')
  assert.equal(measures.length, 1)
  assert.equal(measures[0].name, 'katori')
  assert.equal(measures[0].grams, 180)
  assert.ok(measures[0].id)
})

test('bad measures are rejected without changing the list', () => {
  assert.equal(saveMeasure('rice-white', { name: '   ', grams: 100 }), false)
  assert.equal(saveMeasure('rice-white', { name: 'bowl', grams: 0 }), false)
  assert.equal(saveMeasure('rice-white', { name: 'bowl', grams: -20 }), false)
  assert.equal(saveMeasure('rice-white', { name: 'bowl', grams: 'abc' }), false)
  assert.equal(saveMeasure('', { name: 'bowl', grams: 100 }), false)
  assert.equal(customMeasures('rice-white').length, 1)
})

test('the same name replaces its grams instead of duplicating', () => {
  update(() => saveMeasure('rice-white', { name: 'Katori', grams: 200 }))
  const measures = customMeasures('rice-white')
  assert.equal(measures.length, 1)
  assert.equal(measures[0].grams, 200)
})

test('a food keeps at most four measures', () => {
  for (const name of ['bowl', 'cup', 'plate', 'scoop', 'ladle']) {
    saveMeasure('rice-white', { name, grams: 100 })
  }
  assert.equal(customMeasures('rice-white').length, 4)
  assert.deepEqual(customMeasures('rice-white').map(item => item.name), ['ladle', 'scoop', 'plate', 'cup'])
})

test('measures can be removed by id', () => {
  const [first] = customMeasures('rice-white')
  assert.equal(deleteMeasure('rice-white', first.id), true)
  assert.ok(!customMeasures('rice-white').some(item => item.id === first.id))
  assert.equal(deleteMeasure('rice-white', 'missing'), true)
})

test('measures are stored per profile and survive a saved state', () => {
  saveMeasure('rice-white', { name: 'katori', grams: 180 })
  const first = getProfile()
  const second = addProfile('Other')
  switchProfile(second.id)
  assert.deepEqual(customMeasures('rice-white'), [])

  saveMeasure('rice-white', { name: 'cup', grams: 240 })
  assert.equal(customMeasures('rice-white')[0].grams, 240)

  switchProfile(first.id)
  assert.equal(customMeasures('rice-white').find(item => item.name === 'katori').grams, 180)

  update(() => {})
  const saved = JSON.parse(storage.get('censoris-kcal-v2'))
  const profile = saved.profiles.find(item => item.id === first.id)
  assert.ok(profile.measures['rice-white'].some(item => item.name === 'katori' && item.grams === 180))
})
