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
} = await import('../src/lib/store.js')
const { dayTotals } = await import('../src/lib/calc.js')

test('a logged day keeps its targets after the profile changes', () => {
  const profile = getProfile()
  profile.targetsMode = 'manual'
  profile.targets = { kcal: 2000 }

  const date = todayKey()
  addFood(date, 'lunch', findFood('paneer'), 100)
  assert.equal(dayTotals(profile, getDay(date)).targets.kcal, 2000)

  profile.targets.kcal = 1200
  assert.equal(dayTotals(profile, getDay(date)).targets.kcal, 2000)
})

test('a new day snapshots the current targets', () => {
  const profile = getProfile()
  profile.targetsMode = 'manual'
  profile.targets = { kcal: 1200 }

  const date = addDays(todayKey(), 1)
  getDay(date)
  assert.equal(dayTotals(profile, getDay(date)).targets.kcal, 1200)
})

test('a day without a snapshot falls back to current targets', () => {
  const profile = getProfile()
  profile.targetsMode = 'manual'
  profile.targets = { kcal: 1500 }

  const date = addDays(todayKey(), 2)
  const day = getDay(date, false)
  // Force an old-style day without a targets field.
  delete day.targets
  assert.equal(dayTotals(profile, day).targets.kcal, 1500)
})
