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

const { symptomFoodPatterns } = await import('../src/lib/health.js')

const dates = Array.from({ length: 10 }, (_, index) => `2026-01-${String(19 + index).padStart(2, '0')}`)
const foodsByDate = Object.fromEntries(dates.map((date, index) => [date, index < 5
  ? [{ foodId: 'oats', name: 'Oats' }]
  : [{ foodId: 'salad', name: 'Salad' }],
]))

const symptoms = [
  { date: dates[1], name: 'Headache' },
  { date: dates[2], name: 'Headache' },
  { date: dates[4], name: 'Headache' },
  { date: dates[5], name: 'Headache' },
  { date: dates[6], name: 'Bloating' },
  { date: dates[8], name: 'Bloating' },
]

test('finds supported food-symptom patterns and ignores the rest', () => {
  const report = symptomFoodPatterns({ symptoms, foodsByDate, end: dates.at(-1), days: 30 })
  assert.equal(report.loggedDays, 10)
  assert.equal(report.symptomDays, 6)

  const headache = report.patterns.find(item => item.name === 'Headache')
  assert.ok(headache)
  const oats = headache.suspects.find(item => item.label === 'Oats')
  assert.ok(oats)
  assert.equal(oats.withDays, 5)
  assert.equal(oats.withSymptomDays, 3)
  assert.equal(oats.withoutDays, 5)
  assert.equal(oats.withoutSymptomDays, 1)
  assert.equal(oats.rateWith, 60)
  assert.equal(oats.rateWithout, 20)
  assert.equal(oats.lift, 40)

  const bloating = report.patterns.find(item => item.name === 'Bloating')
  assert.ok(bloating)
  assert.equal(bloating.suspects[0].label, 'Salad')
  assert.equal(bloating.suspects[0].withSymptomDays, 2)
})

test('does not report patterns without enough logged days', () => {
  const shortDates = dates.slice(0, 3)
  const report = symptomFoodPatterns({
    symptoms: symptoms.filter(item => shortDates.includes(item.date)),
    foodsByDate: Object.fromEntries(shortDates.map(date => [date, [{ foodId: 'oats', name: 'Oats' }]])),
    end: shortDates.at(-1),
    days: 30,
  })
  assert.equal(report.loggedDays, 3)
  assert.equal(report.patterns.length, 0)
})
