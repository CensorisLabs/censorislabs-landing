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

const { adaptiveTdeeFor, computeAdaptiveTdee } = await import('../src/lib/adaptive.js')
const { blankDay, getProfile, update } = await import('../src/lib/store.js')

const endDate = '2026-01-28'
const intakeByDate = Object.fromEntries(
  Array.from({ length: 28 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10)
    return [date, 2000]
  }),
)

test('adaptive TDEE uses the weight slope and average intake', () => {
  const result = computeAdaptiveTdee({
    weights: [
      { date: '2026-01-01', kg: 80 },
      { date: '2026-01-05', kg: 79.7 },
      { date: '2026-01-08', kg: 79.5 },
      { date: '2026-01-15', kg: 79 },
      { date: '2026-01-22', kg: 78.5 },
      { date: '2026-01-28', kg: 78 },
    ],
    intakeByDate,
    endDate,
    formulaTdee: 2400,
    goalAdjustment: -550,
    floor: 1200,
  })

  assert.equal(result.available, true)
  assert.equal(result.confidence, 'high')
  assert.equal(result.intakeDays, 28)
  assert.equal(result.coverage, 1)
  assert.equal(result.avgIntake, 2000)
  assert.equal(result.weightChange, -2)
  assert.ok(result.estimatedTdee > 2500 && result.estimatedTdee < 2650)
  assert.ok(result.weeklyChange < 0)
  assert.equal(result.difference, result.estimatedTdee - 2400)
  assert.equal(result.suggestedTarget, Math.round(Math.max(1200, result.estimatedTdee - 550) / 10) * 10)
})

test('adaptive TDEE waits for enough food days and weigh-ins', () => {
  const sparseIntake = Object.fromEntries(Object.entries(intakeByDate).slice(0, 6))
  const foodMissing = computeAdaptiveTdee({ weights: [{ date: '2026-01-01', kg: 80 }, { date: '2026-01-10', kg: 79.8 }, { date: '2026-01-28', kg: 79.5 }], intakeByDate: sparseIntake, endDate })
  assert.equal(foodMissing.available, false)
  assert.match(foodMissing.reason, /food/i)

  const weightMissing = computeAdaptiveTdee({ weights: [{ date: '2026-01-01', kg: 80 }, { date: '2026-01-10', kg: 79.8 }], intakeByDate, endDate })
  assert.equal(weightMissing.available, false)
  assert.match(weightMissing.reason, /weigh-ins/i)
})

test('a manual calorie target does not distort the goal-rate suggestion', () => {
  const dates = Object.keys(intakeByDate)
  update(state => {
    const profile = state.profiles[0]
    profile.goal = 'lose'
    profile.rate = 0.5
    profile.targetsMode = 'manual'
    profile.targets = { ...profile.targets, kcal: 3000 }
    profile.weightKg = 78
    profile.startWeightKg = 80
    profile.weights = [
      { date: dates[0], kg: 80 },
      { date: dates[4], kg: 79.7 },
      { date: dates[7], kg: 79.5 },
      { date: dates[14], kg: 79 },
      { date: dates[21], kg: 78.5 },
      { date: dates[27], kg: 78 },
    ]
    state.logs[profile.id] = {}
    for (const date of dates) {
      const day = blankDay()
      day.meals.breakfast = [{
        id: `manual-${date}`,
        foodId: null,
        name: 'Manual target day',
        grams: 0,
        qty: 1,
        portionLabel: 'Quick add',
        nutrients: { kcal: 2000, p: 100, c: 220, f: 65, fib: 28, sug: 40, na: 1800, micros: { ca: 800, fe: 12, vc: 60, va: 700, k: 2500, mg: 300 } },
        gi: 55,
        cost: 0,
        at: Date.now(),
      }]
      state.logs[profile.id][date] = day
    }
  }, { snapshot: false })

  const result = adaptiveTdeeFor(getProfile(), endDate)
  assert.equal(result.available, true)
  assert.equal(result.suggestedTarget, Math.round(Math.max(1200, result.estimatedTdee - 550) / 10) * 10)
  assert.notEqual(result.suggestedTarget, 3000)
})

test('a flat weight trend estimates maintenance from intake alone', () => {
  const result = computeAdaptiveTdee({
    weights: [
      { date: '2026-01-01', kg: 75 },
      { date: '2026-01-14', kg: 75 },
      { date: '2026-01-28', kg: 75 },
    ],
    intakeByDate,
    endDate,
    days: 28,
  })
  assert.equal(result.available, true)
  assert.equal(result.weightChange, 0)
  assert.equal(result.weeklyChange, 0)
  assert.equal(result.estimatedTdee, 2000)
})
