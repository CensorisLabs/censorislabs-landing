import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ASSET_RETURNS,
  MAX_SCORE,
  PROFILES,
  RISK_QUESTIONS,
  diversification,
  expectedReturn,
  liquidBalance,
  monthlyCapacity,
  profileFor,
  quizComplete,
  quizScore,
  sipProjection,
  starterSteps,
  suggestedMonthly,
} from '../src/domain/investing.ts'
import type { Holding } from '../src/domain/model.ts'

const best = Object.fromEntries(RISK_QUESTIONS.map(question => [question.id, question.options.length - 1]))
const worst = Object.fromEntries(RISK_QUESTIONS.map(question => [question.id, 0]))

test('the questionnaire scores the best and worst answers apart', () => {
  assert.equal(quizScore(best), MAX_SCORE)
  assert.equal(quizScore(worst), 0)
  assert.equal(quizComplete(best), true)
  assert.equal(quizComplete({ horizon: 3 }), false)
})

test('profiles change at the published score bands', () => {
  assert.equal(profileFor(0).id, 'cautious')
  assert.equal(profileFor(4).id, 'cautious')
  assert.equal(profileFor(5).id, 'balanced')
  assert.equal(profileFor(8).id, 'balanced')
  assert.equal(profileFor(9).id, 'growth')
  assert.equal(profileFor(12).id, 'growth')
  assert.equal(profileFor(13).id, 'aggressive')
  assert.equal(profileFor(Number.NaN).id, 'cautious')
})

test('every allocation adds up to 100 and blends the assumed returns', () => {
  for (const profile of Object.values(PROFILES)) {
    const { equity, debt, gold } = profile.allocation
    assert.equal(equity + debt + gold, 100)
  }
  const balanced = expectedReturn(PROFILES.balanced.allocation)
  assert.ok(Math.abs(balanced - (0.5 * ASSET_RETURNS.equity + 0.35 * ASSET_RETURNS.debt + 0.15 * ASSET_RETURNS.gold)) < 1e-9)
  assert.ok(expectedReturn(PROFILES.cautious.allocation) < expectedReturn(PROFILES.aggressive.allocation))
})

test('a SIP projection adds up what was invested and grows it', () => {
  const plan = sipProjection({ monthly: 10000, years: 10, rate: 12 })
  assert.equal(plan.rows.length, 10)
  assert.equal(plan.invested, 1200000)
  assert.ok(plan.value > plan.invested)
  assert.ok(plan.gain > 0)
  assert.equal(plan.rows[0].invested, 120000)
  assert.equal(plan.rows[9], plan.rows[plan.rows.length - 1])
})

test('an annual step-up invests more than a flat SIP', () => {
  const flat = sipProjection({ monthly: 10000, years: 10, rate: 9 })
  const stepped = sipProjection({ monthly: 10000, years: 10, rate: 9, stepUpPct: 10 })
  assert.ok(stepped.invested > flat.invested)
  assert.ok(stepped.value > flat.value)
})

test('a zero SIP projects nothing rather than dividing by zero', () => {
  const plan = sipProjection({ monthly: 0, years: 5, rate: 12 })
  assert.equal(plan.invested, 0)
  assert.equal(plan.value, 0)
  assert.equal(plan.gain, 0)
})

test('years and step-up are clamped to sane limits', () => {
  const plan = sipProjection({ monthly: 1000, years: 100, stepUpPct: 90, rate: 8 })
  assert.equal(plan.rows.length, 40)
  const rounded = sipProjection({ monthly: 1000, years: 0, rate: 8 })
  assert.equal(rounded.rows.length, 1)
})

test('the suggested monthly amount respects both income and expenses', () => {
  assert.equal(suggestedMonthly(100000, 60000), 20000)
  assert.equal(suggestedMonthly(50000, 49000), 1000)
  assert.equal(suggestedMonthly(30000, 30000), 0)
  assert.equal(suggestedMonthly(0, 0), 0)
})

test('monthly capacity never goes negative', () => {
  assert.equal(monthlyCapacity(50000, 70000), 0)
  assert.equal(monthlyCapacity(80000, 30000), 50000)
})

test('liquid balance ignores cards, loans and investments', () => {
  const accounts = [
    { kind: 'Bank account', balance: 200000 },
    { kind: 'Wallet', balance: 5000 },
    { kind: 'Credit card', balance: 40000 },
    { kind: 'Loan', balance: 100000 },
    { kind: 'Investment account', balance: 90000 },
  ]
  assert.equal(liquidBalance(accounts), 205000)
})

test('diversification names what is missing, not just a percentage', () => {
  const holdings: Holding[] = [
    { id: 'h1', name: 'Index fund', type: 'equity', invested: 100000, value: 120000 },
    { id: 'h2', name: 'Short debt', type: 'debt', invested: 50000, value: 53000 },
  ]
  const result = diversification(holdings)
  assert.equal(result.total, 173000)
  assert.deepEqual(result.missing, ['gold'])
  assert.equal(result.shares[0].type, 'equity')
  assert.match(result.note, /No gold yet/)

  const empty = diversification([])
  assert.equal(empty.total, 0)
  assert.equal(empty.missing.length, 3)

  const lopsided = diversification([
    { id: 'h1', name: 'Equity', type: 'equity', invested: 100000, value: 900000 },
    { id: 'h2', name: 'Debt', type: 'debt', invested: 50000, value: 50000 },
    { id: 'h3', name: 'Gold', type: 'gold', invested: 50000, value: 50000 },
  ])
  assert.match(lopsided.note, /90%/)
  assert.deepEqual(lopsided.missing, [])
})

test('the starter steps always put the safety net first', () => {
  const steps = starterSteps(PROFILES.growth)
  assert.equal(steps.length, 5)
  assert.match(steps[0].title, /safety net/i)
  assert.match(steps[0].body, /Three months/)
  assert.match(steps[2].body, /65% equity/)
})
