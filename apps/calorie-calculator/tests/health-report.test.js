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

const { healthReportModel, healthReportText } = await import('../src/lib/health.js')

const end = '2026-03-31'
const vitals = [
  { date: '2026-02-01', systolic: 150, diastolic: 95, at: 1 },
  { date: '2026-03-28', systolic: 140, diastolic: 95, pulse: 70, at: 2 },
  { date: '2026-03-30', systolic: 118, diastolic: 76, pulse: 64, spo2: 98, at: 3 },
]

const medications = [
  { id: 'med-a', name: 'Vitamin D3', active: true },
  { id: 'med-b', name: 'Iron', active: true },
  { id: 'med-c', name: 'Stopped medicine', active: false },
]
const medicationLogs = [
  { medId: 'med-a', date: '2026-03-29' },
  { medId: 'med-a', date: '2026-03-30' },
  { medId: 'med-b', date: '2026-03-30' },
  { medId: 'med-c', date: '2026-03-30' },
]

const symptoms = [
  { date: '2026-03-10', name: 'Headache' },
  { date: '2026-03-19', name: 'Headache' },
  { date: '2026-03-21', name: 'Headache' },
  { date: '2026-03-25', name: 'headache' },
  { date: '2026-01-01', name: 'Nausea' },
]

const trialDays = Array.from({ length: 14 }, (_, index) => `2026-03-${String(18 + index).padStart(2, '0')}`)
const foodsByDate = Object.fromEntries(trialDays.map((date, index) => [date, [
  { foodId: 'rice', name: 'Rice' },
  ...(index < 3 ? [{ foodId: 'oats', name: 'Oats' }] : []),
]]))
const trials = [{
  id: 'trial-1',
  symptom: 'Headache',
  foodId: 'oats',
  foodName: 'Oats',
  days: 14,
  baselineDays: 14,
  startDate: trialDays[0],
  status: 'active',
  endedAt: null,
}]

const model = healthReportModel({ profile: { name: 'Asha' }, vitals, medications, medicationLogs, symptoms, trials, foodsByDate, end, days: 30 })

test('like-for-like comparison: report uses only the requested window', () => {
  assert.equal(model.start, '2026-03-02')
  assert.equal(model.end, end)
  assert.equal(model.days, 30)
  assert.equal(model.readings, 2)
  assert.equal(model.profileName, 'Asha')
})

test('latest in-window reading wins and is categorised', () => {
  const bp = model.vitals.find(row => row.label === 'Blood pressure')
  assert.equal(bp.value, '118/76')
  assert.equal(bp.category.label, 'In range')
  const pulse = model.vitals.find(row => row.label === 'Resting pulse')
  assert.equal(pulse.value, '64')
  const spo2 = model.vitals.find(row => row.label === 'Blood oxygen')
  assert.equal(spo2.category.label, 'In range')
})

test('seven-day averages and medicine adherence are summarised', () => {
  assert.equal(model.averages.systolic, 129)
  assert.equal(model.averages.diastolic, 86)
  assert.equal(model.averages.pulse, 67)
  assert.deepEqual(model.medications, { active: 2, taken: 3, expected: 14, pct: 21 })
})

test('symptoms and trials keep their support counts', () => {
  assert.equal(model.symptoms.total, 4)
  assert.deepEqual(model.symptoms.top[0], { name: 'Headache', count: 4 })
  assert.equal(model.trials.length, 1)
  assert.equal(model.trials[0].elapsedDays, 14)
  assert.equal(model.trials[0].adherencePct, 79)
  assert.equal(model.trials[0].baselineRate, 7)
  assert.equal(model.trials[0].trialRate, 21)
  assert.equal(model.trials[0].change, 14)
})

test('plain text carries the same numbers without HTML', () => {
  const text = healthReportText(model)
  assert.match(text, /Health summary/)
  assert.match(text, /Asha · 2 Mar – 31 Mar · 30 days/)
  assert.match(text, /Blood pressure: 118\/76 mmHg · In range/)
  assert.match(text, /7-day average: 129\/86 mmHg · pulse 67 bpm/)
  assert.match(text, /3 of 14 doses ticked \(21%\) across 2 medicines/)
  assert.match(text, /4 notes · Headache 4×/)
  assert.match(text, /Headache vs Oats · 14 of 14 days/)
  assert.match(text, /baseline 7% → trial 21% \(\+14 pts\)/)
  assert.doesNotMatch(text, /<[a-z]/i)
})

test('an empty diary still produces a readable summary', () => {
  const empty = healthReportModel({ end, days: 30 })
  const text = healthReportText(empty)
  assert.equal(empty.vitals.length, 0)
  assert.equal(empty.trials.length, 0)
  assert.match(text, /No readings in this period\./)
  assert.match(text, /No medicines tracked\./)
  assert.match(text, /No symptoms noted\./)
  assert.match(text, /No trials recorded\./)
  assert.equal(healthReportText(null), '')
})
