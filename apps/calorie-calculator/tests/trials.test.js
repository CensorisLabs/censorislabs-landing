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

const { trialSummary } = await import('../src/lib/health.js')
const { startSymptomTrial, completeSymptomTrial, removeSymptomTrial, update, state } = await import('../src/lib/store.js')

const dates = Array.from({ length: 14 }, (_, index) => `2026-01-${String(10 + index).padStart(2, '0')}`)
const foodsByDate = Object.fromEntries(dates.map((date, index) => [date, [
  { foodId: 'rice', name: 'Rice' },
  ...(index < 3 ? [{ foodId: 'oats', name: 'Oats' }] : []),
]]))
const symptoms = [
  { date: '2026-01-02', name: 'Headache' },
  { date: '2026-01-04', name: 'Headache' },
  { date: dates[0], name: 'Headache' },
  { date: dates[2], name: 'Headache' },
  { date: dates[4], name: 'Headache' },
  { date: dates[5], name: 'Headache' },
]
const trial = {
  id: 'trial-1',
  symptom: 'Headache',
  foodId: 'oats',
  foodName: 'Oats',
  days: 14,
  baselineDays: 14,
  startDate: dates[0],
  status: 'active',
  endedAt: null,
}

test('summarises trial, exposure and baseline rates', () => {
  const summary = trialSummary(trial, symptoms, foodsByDate, '2026-01-24')
  assert.equal(summary.status, 'review')
  assert.equal(summary.elapsedDays, 14)
  assert.equal(summary.symptomDays, 4)
  assert.equal(summary.symptomFreeDays, 10)
  assert.equal(summary.loggedDays, 14)
  assert.equal(summary.exposedDays, 3)
  assert.equal(summary.adherencePct, 79)
  assert.equal(summary.baselineSymptomDays, 2)
  assert.equal(summary.baselineRate, 14)
  assert.equal(summary.trialRate, 29)
  assert.equal(summary.change, 15)
})

test('completing early freezes the trial window', () => {
  const summary = trialSummary({ ...trial, status: 'completed', endedAt: dates[5] }, symptoms, foodsByDate, '2026-01-24')
  assert.equal(summary.status, 'completed')
  assert.equal(summary.elapsedDays, 6)
  assert.equal(summary.symptomDays, 4)
  assert.equal(summary.symptomFreeDays, 2)
  assert.equal(summary.trialRate, 67)
})

test('starts, completes and removes a trial in local state', () => {
  let created = null
  update(() => { created = startSymptomTrial({ symptom: 'Bloating', foodId: 'milk', foodName: 'Milk', days: 21 }) }, { snapshot: false })
  assert.ok(created)
  assert.equal(state.trials[0].symptom, 'Bloating')
  assert.equal(state.trials[0].days, 21)
  assert.equal(state.trials[0].status, 'active')

  update(() => completeSymptomTrial(created.id, '2026-11-20'), { snapshot: false })
  assert.equal(state.trials[0].status, 'completed')
  assert.equal(state.trials[0].endedAt, '2026-11-20')

  update(() => removeSymptomTrial(created.id), { snapshot: false })
  assert.equal(state.trials.some(item => item.id === created.id), false)
  assert.equal(startSymptomTrial({ symptom: 'Headache', foodName: '' }), null)
})
