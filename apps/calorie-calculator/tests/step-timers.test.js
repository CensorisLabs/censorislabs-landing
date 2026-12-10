import test from 'node:test'
import assert from 'node:assert/strict'

const { parseStepDuration, formatDuration } = await import('../src/lib/step-timers.js')

test('reads minutes', () => {
  assert.equal(parseStepDuration('Simmer for 10 min'), 600)
  assert.equal(parseStepDuration('cook 15 minutes'), 900)
  assert.equal(parseStepDuration('rest 5 mins'), 300)
})

test('reads hours and seconds', () => {
  assert.equal(parseStepDuration('Bake 1 hour'), 3600)
  assert.equal(parseStepDuration('Rest 1 hr 30 min'), 5400)
  assert.equal(parseStepDuration('Cool 90 seconds'), 90)
})

test('combines multiple durations', () => {
  assert.equal(parseStepDuration('Simmer 10 min, then rest 5 minutes'), 900)
})

test('returns null without a duration', () => {
  assert.equal(parseStepDuration('Stir until smooth'), null)
  assert.equal(parseStepDuration(''), null)
  assert.equal(parseStepDuration(null), null)
})

test('ignores junk numbers', () => {
  assert.equal(parseStepDuration('Use 2 eggs'), null)
})

test('formats durations compactly', () => {
  assert.equal(formatDuration(600), '10m 00s')
  assert.equal(formatDuration(3661), '1h 1m 01s')
  assert.equal(formatDuration(45), '45s')
})
