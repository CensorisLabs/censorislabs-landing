import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STEP_SOURCES, shouldImportSteps, stepImportOutcome, stepSourceLabel, stepSourceOf } from '../src/lib/stepSource.js'

// One number per day, one owner per number. These tests pin the rule that keeps
// an import from undoing a correction someone typed by hand.

test('a day with no steps has no source', () => {
  assert.equal(stepSourceOf({ steps: null }), null)
  assert.equal(stepSourceOf({ steps: 0 }), null)
  assert.equal(stepSourceOf({}), null)
  assert.equal(stepSourceLabel({ steps: 0 }), null)
  assert.equal(shouldImportSteps({ steps: 0 }, 8000), true)
})

test('a typed count is never replaced by an import', () => {
  const typed = { steps: 3000, stepSource: 'manual' }
  assert.equal(shouldImportSteps(typed, 9000), false)
  assert.equal(shouldImportSteps(typed, 3000), false)
  assert.equal(shouldImportSteps(typed, 900), false)
  assert.equal(stepImportOutcome(typed, 9000), 'kept')
  assert.equal(stepSourceLabel(typed), 'Typed by you')
})

test('an automatic count is only replaced by a larger one', () => {
  const imported = { steps: 9000, stepSource: 'health' }
  assert.equal(shouldImportSteps(imported, 9500), true)
  assert.equal(shouldImportSteps(imported, 9000), false)
  assert.equal(shouldImportSteps(imported, 4000), false)
  assert.equal(stepImportOutcome(imported, 9000), 'kept-larger')
  const sensor = { steps: 2000, stepSource: 'device' }
  assert.equal(shouldImportSteps(sensor, 8000), true)
})

test('a day counted before sources were recorded behaves like an automatic count', () => {
  const legacy = { steps: 5000 }
  assert.equal(stepSourceOf(legacy), 'legacy')
  assert.equal(stepSourceLabel(legacy), 'Source not recorded')
  assert.equal(shouldImportSteps(legacy, 6000), true)
  assert.equal(shouldImportSteps(legacy, 4000), false)
})

test('importing the same file twice writes steps once', () => {
  const day = { steps: 0 }
  assert.equal(shouldImportSteps(day, 8400), true)
  const after = { steps: 8400, stepSource: 'health' }
  assert.equal(shouldImportSteps(after, 8400), false)
  assert.equal(stepImportOutcome(after, 8400), 'kept-larger')
})

test('zero and junk imports are ignored', () => {
  assert.equal(shouldImportSteps({ steps: 0 }, 0), false)
  assert.equal(shouldImportSteps({ steps: 5000, stepSource: 'health' }, NaN), false)
  assert.equal(stepImportOutcome({ steps: 0 }, 0), 'empty')
})

test('every source has a label and a note the UI can show', () => {
  for (const [key, value] of Object.entries(STEP_SOURCES)) {
    assert.ok(value.label, key)
    assert.ok(value.note, key)
  }
  assert.equal(stepSourceOf({ steps: 100, stepSource: 'nonsense' }), 'legacy')
})
