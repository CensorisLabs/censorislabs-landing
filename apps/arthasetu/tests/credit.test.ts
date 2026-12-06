import test from 'node:test'
import assert from 'node:assert/strict'
import { cardHealth, creditSummary, paydownToTarget, simulateScore, utilisationBand } from '../src/domain/credit.ts'

test('utilisation bands follow the 10% and 30% thresholds', () => {
  assert.equal(utilisationBand(0).key, 'none')
  assert.equal(utilisationBand(0.05).key, 'low')
  assert.equal(utilisationBand(0.2).key, 'moderate')
  assert.equal(utilisationBand(0.4).key, 'high')
  assert.equal(utilisationBand(0.75).key, 'maxed')
  assert.equal(utilisationBand(1.4).tone, 'bad')
})

test('card health adds headroom, interest and a pay-to-target figure', () => {
  const [card] = cardHealth([{ id: 'c1', name: 'Card', balance: 50000, limit: 100000, apr: 36 }], 0.1)
  assert.equal(card.utilisation, 0.5)
  assert.equal(card.headroom, 50000)
  assert.equal(card.payToTarget, 40000)
  assert.equal(card.monthlyInterest, 1500)
  assert.equal(card.minimumPayment, 2500)
  assert.equal(card.band.key, 'high')
})

test('a card without a limit is treated as zero utilisation, not a divide-by-zero', () => {
  const [card] = cardHealth([{ id: 'c1', name: 'Charge card', balance: 12000, limit: 0 }], 0.1)
  assert.equal(card.utilisation, 0)
  assert.equal(card.band.key, 'none')
  assert.equal(card.payToTarget, 12000)
})

test('summary aggregates cards and flags a stretched limit', () => {
  const summary = creditSummary([
    { id: 'c1', name: 'Card A', balance: 50000, limit: 100000, apr: 36 },
    { id: 'c2', name: 'Card B', balance: 0, limit: 50000, apr: 42 },
  ], 0.3)
  assert.equal(summary.balance, 50000)
  assert.equal(summary.limit, 150000)
  assert.ok(Math.abs(summary.utilisation - 1 / 3) < 1e-9)
  assert.equal(summary.monthlyInterest, 1500)
  assert.equal(summary.payToTarget, 5000)
  assert.equal(summary.stretched, true)
  assert.deepEqual(summary.cards.map(card => card.id), ['c1', 'c2'])
})

test('the score simulator rewards utilisation under 10%', () => {
  const result = simulateScore({ score: 720, utilisation: 0.5, targetUtilisation: 0.1 })
  assert.equal(result.delta, 27)
  assert.equal(result.estimate, 747)
  assert.match(result.note, /utilisation/i)
})

test('the simulator penalises a jump to near-limit balances', () => {
  const result = simulateScore({ score: 700, utilisation: 0.1, targetUtilisation: 0.8 })
  assert.ok(result.delta < -50)
  assert.equal(result.estimate, 700 + result.delta)
  assert.match(result.note, /would work against/)
})

test('no change means no movement', () => {
  const result = simulateScore({ score: 760, utilisation: 0.08, targetUtilisation: 0.08 })
  assert.equal(result.delta, 0)
  assert.equal(result.estimate, 760)
})

test('paydown reaches the target balance and reports the interest paid', () => {
  const plan = paydownToTarget({ balance: 50000, limit: 100000, apr: 36, payment: 5000, targetRatio: 0.1 })
  assert.equal(plan.targetBalance, 10000)
  assert.equal(plan.reachesTarget, true)
  assert.equal(plan.months, 10)
  // Ten months at 36% on a falling balance costs roughly ₹9.9k in interest.
  assert.ok(plan.interest > 9000 && plan.interest < 11000)
  assert.equal(plan.schedule.length, 10)
  assert.equal(plan.schedule.at(-1)?.balance, 10000)
})

test('a payment below the monthly interest never clears the card', () => {
  const plan = paydownToTarget({ balance: 100000, limit: 200000, apr: 48, payment: 1000 })
  assert.equal(plan.months, Infinity)
  assert.equal(plan.reachesTarget, false)
})

test('a card already inside the target needs no payment', () => {
  const plan = paydownToTarget({ balance: 20000, limit: 100000, apr: 36, payment: 5000, targetRatio: 0.3 })
  assert.equal(plan.months, 0)
  assert.equal(plan.interest, 0)
  assert.equal(plan.totalPaid, 0)
})
