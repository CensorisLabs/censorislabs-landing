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
  addFood,
  getDay,
  todayKey,
  addDays,
  getProfile,
  findFood,
  applyTargets,
} = await import('../src/lib/store.js')
const { dayTotals } = await import('../src/lib/calc.js')

test('saved targets apply to the open day at once', () => {
  const profile = getProfile()
  const date = todayKey()
  addFood(date, 'lunch', findFood('paneer'), 100)
  assert.notEqual(dayTotals(profile, getDay(date)).targets.kcal, 2590)

  applyTargets({
    targetsMode: 'manual',
    targets: { kcal: 2590, protein: 200, carbs: 200, fat: 110 },
  }, [date])

  const totals = dayTotals(profile, getDay(date))
  assert.equal(totals.targets.kcal, 2590)
  assert.equal(totals.targets.protein, 200)
  assert.equal(totals.targets.carbs, 200)
  assert.equal(totals.targets.fat, 110)
})

test('other days keep their own target snapshot', () => {
  const profile = getProfile()
  const yesterday = addDays(todayKey(), -1)
  addFood(yesterday, 'lunch', findFood('paneer'), 100)
  const before = dayTotals(profile, getDay(yesterday)).targets.kcal

  applyTargets({
    targetsMode: 'manual',
    targets: { kcal: 2100, protein: 180, carbs: 180, fat: 90 },
  }, [todayKey()])

  assert.equal(dayTotals(profile, getDay(yesterday)).targets.kcal, before)
})
