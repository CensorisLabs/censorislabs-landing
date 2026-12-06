import test from 'node:test'
import assert from 'node:assert/strict'
import { contribute, goalProgress, goalsSummary, safeGoal, type Goal } from '../src/domain/goals.ts'

const goal = (overrides: Partial<Goal> = {}): Goal => ({ id: 'g1', name: 'Emergency fund', target: 100000, saved: 40000, ...overrides })

test('progress reports remaining amount and share saved', () => {
  const progress = goalProgress(goal(), '2026-11-10')
  assert.equal(progress.remaining, 60000)
  assert.equal(progress.pct, 0.4)
  assert.equal(progress.monthsLeft, null)
  assert.equal(progress.requiredMonthly, null)
})

test('a target date sets the required monthly contribution', () => {
  const progress = goalProgress(goal({ targetDate: '2027-03-01' }), '2026-11-10')
  assert.equal(progress.monthsLeft, 4)
  assert.equal(progress.requiredMonthly, 15000)
  assert.equal(progress.monthly, 15000)
  assert.equal(progress.onTrack, true)
  assert.equal(progress.status, 'ahead')
})

test('a slow contribution is flagged as behind the date', () => {
  const progress = goalProgress(goal({ targetDate: '2027-03-01', monthly: 10000 }), '2026-11-10')
  assert.equal(progress.status, 'behind')
  assert.equal(progress.monthsToFinish, 6)
  assert.equal(progress.projectedDate, '2027-05-10')
  assert.equal(progress.onTrack, false)
})

test('a goal with no plan is idle rather than on track', () => {
  const progress = goalProgress(goal({ targetDate: undefined, monthly: undefined }), '2026-11-10')
  assert.equal(progress.status, 'idle')
  assert.equal(progress.projectedDate, null)
})

test('a completed goal is done and needs nothing', () => {
  const progress = goalProgress(goal({ saved: 100000, monthly: 5000 }), '2026-11-10')
  assert.equal(progress.remaining, 0)
  assert.equal(progress.status, 'done')
  assert.equal(progress.monthsToFinish, 0)
  assert.equal(progress.projectedDate, '2026-11-10')
})

test('contributions stop at the target instead of overshooting', () => {
  assert.equal(contribute(goal(), 25000).saved, 65000)
  assert.equal(contribute(goal(), 90000).saved, 100000)
  assert.equal(contribute(goal(), -500).saved, 40000)
})

test('summary combines open goals and measures the monthly commitment', () => {
  const summary = goalsSummary([
    goal({ id: 'g1', target: 100000, saved: 40000, monthly: 10000 }),
    goal({ id: 'g2', name: 'Laptop', target: 80000, saved: 80000 }),
    goal({ id: 'g3', name: 'Trip', target: 60000, saved: 15000, targetDate: '2027-04-01', monthly: 4000 }),
  ], 50000, '2026-11-10')
  assert.equal(summary.count, 3)
  assert.equal(summary.done, 1)
  assert.equal(summary.target, 240000)
  assert.equal(summary.saved, 135000)
  assert.equal(summary.remaining, 105000)
  assert.equal(summary.monthlyCommitment, 14000)
  assert.equal(summary.commitmentRatio, 0.28)
  assert.equal(summary.behind, 1)
  assert.equal(summary.next?.id, 'g3')
})

test('safeGoal trims and rounds untrusted values', () => {
  const cleaned = safeGoal({ id: 'x', name: '   ', target: 12.6, saved: -5, monthly: 0 })
  assert.equal(cleaned.name, 'Goal')
  assert.equal(cleaned.target, 13)
  assert.equal(cleaned.saved, 0)
  assert.equal(cleaned.monthly, undefined)
})
