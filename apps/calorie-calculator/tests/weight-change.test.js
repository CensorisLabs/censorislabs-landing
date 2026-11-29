import test from 'node:test'
import assert from 'node:assert/strict'
import { weightChange } from '../src/lib/calc.js'

const TODAY = new Date(2026, 10, 29) // 29 November 2026, local time

test('a 30-day change is measured from the first weigh-in inside the window', () => {
  const profile = { weightKg: 69, weights: [
    { date: '2026-11-20', kg: 69.5 },
    { date: '2026-11-10', kg: 70 },
  ] }
  assert.equal(weightChange(profile, 30, TODAY), -1)
})

test('a weigh-in before the window is not used as a 30-day baseline', () => {
  const profile = { weightKg: 69, weights: [
    { date: '2026-08-01', kg: 75 },
    { date: '2026-11-01', kg: 72 },
  ] }
  assert.equal(weightChange(profile, 30, TODAY), -3, 'the November weigh-in is the baseline, not August')
})

test('no weigh-in in the window means no 30-day answer', () => {
  const profile = { weightKg: 69, weights: [{ date: '2026-09-01', kg: 72 }] }
  assert.equal(weightChange(profile, 30, TODAY), null)
  assert.equal(weightChange({ weightKg: 69, weights: [] }, 30, TODAY), null)
})

test('the window boundary is a local calendar day, inclusive', () => {
  const profile = { weightKg: 70, weights: [{ date: '2026-10-30', kg: 71 }] }
  assert.equal(weightChange(profile, 30, TODAY), -1, 'exactly 30 days back still counts')
  const justOutside = { weightKg: 70, weights: [{ date: '2026-10-29', kg: 71 }] }
  assert.equal(weightChange(justOutside, 30, TODAY), null)
})

test('a steady weight reads as zero rather than nothing', () => {
  const profile = { weightKg: 70, weights: [{ date: '2026-11-25', kg: 70 }] }
  assert.equal(weightChange(profile, 30, TODAY), 0)
})
