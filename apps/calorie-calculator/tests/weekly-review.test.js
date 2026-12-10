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

const { weeklyReviewModel, weeklyReviewText } = await import('../src/lib/weekly.js')
const { blankProfile } = await import('../src/lib/store.js')
const { zeroNutrients } = await import('../src/lib/calc.js')

const end = '2026-03-31'

function entry(kcal, p) {
  return {
    id: `entry-${Math.random().toString(36).slice(2)}`,
    foodId: 'test-food',
    name: 'Test food',
    grams: 100,
    nutrients: { ...zeroNutrients(), kcal, p, c: 50, f: 20, fib: 5 },
  }
}

function dayWith({ kcal = 0, p = 30, water = 0, steps = 0 } = {}) {
  return {
    meals: { breakfast: kcal ? [entry(kcal, p)] : [], lunch: [], dinner: [], snacks: [] },
    water,
    steps,
    exercise: [],
  }
}

function profile() {
  const item = blankProfile('Asha')
  item.weights = []
  item.targetsMode = 'manual'
  item.targets = { kcal: 2000, protein: 100, carbs: 220, fat: 65, fiber: 28, water: 2500, sugar: 50, sodium: 2300 }
  item.goal = 'lose'
  return item
}

// This week (25–31 Mar) is lighter and better hydrated than the week before
// (18–24 Mar), with six logged days in each.
const days = {}
for (let offset = 6; offset >= 0; offset -= 1) {
  const date = new Date(Date.UTC(2026, 2, 31 - offset)).toISOString().slice(0, 10)
  days[date] = dayWith({ kcal: 1800, p: 110, water: 2600, steps: 9000 })
}
for (let offset = 13; offset >= 7; offset -= 1) {
  const date = new Date(Date.UTC(2026, 2, 31 - offset)).toISOString().slice(0, 10)
  days[date] = dayWith({ kcal: 2400, p: 80, water: 1200, steps: 5000 })
}

test('compares this week with the week before', () => {
  const review = weeklyReviewModel({ profile: profile(), days, end, span: 7 })
  assert.equal(review.current.avgKcal, 1800)
  assert.equal(review.previous.avgKcal, 2400)
  assert.equal(review.current.loggedDays, 7)
  const intake = review.comparisons.find(row => row.key === 'avgKcal')
  assert.deepEqual({ current: intake.current, previous: intake.previous, delta: intake.delta }, { current: 1800, previous: 2400, delta: -600 })
  const steps = review.comparisons.find(row => row.key === 'stepAverage')
  assert.equal(steps.delta, 4000)
})

test('lists wins and one next step', () => {
  const review = weeklyReviewModel({ profile: profile(), days, end, span: 7 })
  const keys = review.wins.map(row => row.key)
  assert.ok(keys.includes('consistency'))
  assert.ok(keys.includes('protein'))
  assert.ok(keys.includes('water'))
  assert.ok(keys.includes('steps'))
  // Two weigh-ins are needed before a trend can be reviewed.
  assert.equal(review.nextStep.key, 'weigh-in')
  assert.ok(review.nextStep.title.length > 0)
})

test('reports an empty week without inventing data', () => {
  const review = weeklyReviewModel({ profile: profile(), days: {}, end, span: 7 })
  assert.equal(review.current.loggedDays, 0)
  assert.equal(review.current.avgKcal, 0)
  assert.deepEqual(review.wins, [])
  assert.equal(review.nextStep.key, 'start-logging')
  assert.equal(review.current.bestDay, null)
})

test('leaves averages uncompared when the earlier week was not logged', () => {
  const review = weeklyReviewModel({ profile: profile(), days, end, span: 7, plans: {} })
  const empty = weeklyReviewModel({ profile: profile(), days: {}, end, span: 7 })
  const averages = empty.comparisons.filter(row => ['avgKcal', 'avgProtein', 'avgScore'].includes(row.key))
  assert.ok(averages.every(row => row.previous == null && row.delta == null))
  assert.equal(empty.comparisons.find(row => row.key === 'loggedDays').previous, 0)
  assert.equal(review.comparisons.find(row => row.key === 'avgKcal').previous, 2400)
})

test('reads the weight trend inside the week', () => {
  const item = profile()
  item.weights = [
    { date: '2026-03-18', kg: 82 },
    { date: '2026-03-26', kg: 80 },
    { date: '2026-03-31', kg: 79.4 },
  ]
  const review = weeklyReviewModel({ profile: item, days, end, span: 7 })
  assert.equal(review.current.weighIns, 2)
  assert.equal(review.current.weightStart, 80)
  assert.equal(review.current.weightEnd, 79.4)
  assert.equal(review.current.weightChange, -0.6)
  assert.ok(review.wins.some(row => row.key === 'weight'))
  assert.ok(!review.watchouts.some(row => row.key === 'weight'))
  assert.notEqual(review.nextStep.key, 'weigh-in')
})

test('writes a copyable plain-text review', () => {
  const review = weeklyReviewModel({ profile: profile(), days, end, span: 7 })
  const text = weeklyReviewText(review)
  assert.match(text, /Week in review/)
  assert.match(text, /AGAINST LAST WEEK/)
  assert.match(text, /NEXT STEP/)
  assert.ok(text.includes(review.nextStep.title))
  assert.match(text, /Generated locally/)
})
