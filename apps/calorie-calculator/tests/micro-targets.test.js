import test from 'node:test'
import assert from 'node:assert/strict'

const { MICRO_TARGETS, microTargetsFor, microCoverageFor } = await import('../src/lib/calc.js')

const targetMap = profile => Object.fromEntries(microTargetsFor(profile).map(item => [item.key, item.target]))

test('a younger woman gets higher iron and lower potassium targets', () => {
  const targets = targetMap({ sex: 'female', age: 30 })
  assert.equal(targets.fe, 18)
  assert.equal(targets.ca, 1000)
  assert.equal(targets.vc, 75)
  assert.equal(targets.va, 700)
  assert.equal(targets.k, 2600)
  assert.equal(targets.mg, 310)
})

test('a younger man gets the male reference intakes', () => {
  const targets = targetMap({ sex: 'male', age: 30 })
  assert.equal(targets.fe, 8)
  assert.equal(targets.vc, 90)
  assert.equal(targets.va, 900)
  assert.equal(targets.k, 3400)
  assert.equal(targets.mg, 400)
  assert.equal(targets.ca, 1000)
})

test('iron drops and calcium rises after 50 for women', () => {
  const targets = targetMap({ sex: 'female', age: 55 })
  assert.equal(targets.fe, 8)
  assert.equal(targets.ca, 1200)
})

test('men need more calcium after 70, not after 50', () => {
  assert.equal(targetMap({ sex: 'male', age: 55 }).ca, 1000)
  assert.equal(targetMap({ sex: 'male', age: 75 }).ca, 1200)
})

test('missing or bad profile fields fall back to the adult defaults', () => {
  assert.deepEqual(targetMap({}), targetMap({ sex: 'female', age: 30 }))
  assert.deepEqual(targetMap({ sex: 'female', age: 'old' }), targetMap({ sex: 'female', age: 30 }))
  assert.deepEqual(targetMap({ sex: 'female', age: 0 }), targetMap({ sex: 'female', age: 30 }))
})

test('targets keep the shared order and include vitamin A', () => {
  assert.deepEqual(MICRO_TARGETS.map(item => item.key), ['ca', 'fe', 'vc', 'va', 'k', 'mg'])
  for (const item of microTargetsFor({ sex: 'male', age: 40 })) {
    assert.ok(item.target > 0, `${item.key} has a positive target`)
    assert.ok(item.unit && item.label, `${item.key} keeps its label and unit`)
  }
})

test('coverage is the average percentage of the profile targets', () => {
  const woman = { sex: 'female', age: 30 }
  const full = { ca: 1000, fe: 18, vc: 75, va: 700, k: 2600, mg: 310 }
  assert.equal(microCoverageFor(full, woman), 100)
  assert.equal(microCoverageFor(Object.fromEntries(Object.entries(full).map(([key, value]) => [key, value / 2])), woman), 50)
  assert.equal(microCoverageFor({}, woman), 0)
  assert.equal(microCoverageFor(), 0)
})

test('coverage follows the profile, not a fixed reference', () => {
  const intake = { ca: 1000, fe: 18, vc: 75, va: 700, k: 2600, mg: 310 }
  assert.equal(microCoverageFor(intake, { sex: 'female', age: 30 }), 100)
  assert.ok(microCoverageFor(intake, { sex: 'male', age: 30 }) > 100)
})
