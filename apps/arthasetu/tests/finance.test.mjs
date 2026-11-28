import { test } from 'node:test'
import assert from 'node:assert/strict'
import { amortization, cagr, debtPayoff, savingsRate, xirr } from '../src/domain/finance.ts'

const near = (actual, expected, label, tolerance = 0.01) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, got ${actual}`)
}
const day = iso => new Date(`${iso}T00:00:00Z`)

// Hand-computed expectations, so a unit change like the percent-versus-fraction
// mix-up that broke the debt planner fails here instead of on screen.

test('CAGR compounds over whole years', () => {
  near(cagr(100000, 200000, 10), 0.071773, 'doubling in ten years', 0.00001)
  near(cagr(100000, 100000, 5), 0, 'flat')
  assert.equal(cagr(0, 100, 5), null)
  assert.equal(cagr(100, -50, 5), null)
  assert.equal(cagr(100, 200, 0), null)
})

test('savings rate keeps a shortfall visible', () => {
  near(savingsRate(100000, 70000), 0.3, 'saved 30%')
  near(savingsRate(100000, 120000), -0.2, 'overspent 20%')
  assert.equal(savingsRate(0, 5000), null)
})

test('amortization clears the balance in the term', () => {
  const schedule = amortization(100000, 0.12, 12)
  assert.equal(schedule.length, 12)
  // 1 lakh at 1% a month for 12 months: EMI 8,884.88, about 6,618.5 interest.
  near(schedule[0].payment, 8884.88, 'EMI', 0.01)
  near(schedule.reduce((sum, row) => sum + row.interest, 0), 6618.56, 'total interest', 1)
  assert.ok(schedule.at(-1).balance < 0.01, 'balance cleared')
  assert.ok(schedule.every(row => row.balance >= 0), 'never negative')
})

test('an extra payment shortens the loan and cuts interest', () => {
  const base = amortization(100000, 0.12, 12)
  const faster = amortization(100000, 0.12, 12, 5000)
  assert.ok(faster.length < base.length, `${faster.length} should be fewer than ${base.length} months`)
  const interest = rows => rows.reduce((sum, row) => sum + row.interest, 0)
  assert.ok(interest(faster) < interest(base), 'extra payment must save interest')
  assert.ok(faster.at(-1).balance < 0.01, 'extra payment still clears the balance')
})

test('a zero-rate loan divides evenly without interest', () => {
  const schedule = amortization(120000, 0, 12)
  assert.equal(schedule.length, 12)
  assert.equal(schedule[0].payment, 10000)
  assert.ok(schedule.every(row => row.interest === 0))
  assert.ok(schedule.at(-1).balance < 0.01)
})

test('debt payoff treats annualRate as a percentage', () => {
  // 1 lakh at 24% a year with a 5,000 minimum: 26 months, about 28,987 interest.
  // Reading 24 as a fraction made interest exceed the payment and the loan
  // never closed, which is exactly what the screen used to show.
  const card = { id: 'card', name: 'Card', balance: 100000, annualRate: 24, minimumPayment: 5000 }
  const result = debtPayoff([card], 0, 'avalanche')
  assert.equal(result.paidOff, true)
  assert.equal(result.months, 26)
  near(result.totalInterest, 28987, 'total interest', 2)
  near(result.totalPaid, 128987, 'total paid', 2)
  assert.ok(result.rows.at(-1).balance < 0.01)
})

test('avalanche costs less interest than snowball on the same budget', () => {
  const debts = [
    { id: 'card', name: 'Card', balance: 80000, annualRate: 36, minimumPayment: 3000 },
    { id: 'loan', name: 'Loan', balance: 40000, annualRate: 9, minimumPayment: 2500 },
  ]
  const avalanche = debtPayoff(debts, 5000, 'avalanche')
  const snowball = debtPayoff(debts, 5000, 'snowball')
  assert.equal(avalanche.paidOff, true)
  assert.equal(snowball.paidOff, true)
  assert.ok(avalanche.totalInterest < snowball.totalInterest, 'highest rate first must cost less')
  near(avalanche.totalInterest, 19137, 'avalanche interest', 5)
  near(snowball.totalInterest, 24966, 'snowball interest', 5)
})

test('a payment smaller than the monthly interest is reported as unpaid', () => {
  const stuck = { id: 'stuck', name: 'Stuck', balance: 100000, annualRate: 24, minimumPayment: 1000 }
  const result = debtPayoff([stuck], 0, 'avalanche')
  assert.equal(result.paidOff, false)
  assert.ok(Number.isFinite(result.totalInterest), 'interest stays finite while it grows')
  assert.ok(result.rows.length <= 1200)
})

test('no usable debts is an empty, settled result', () => {
  const empty = debtPayoff([], 5000, 'snowball')
  assert.equal(empty.months, 0)
  assert.equal(empty.paidOff, true)
  assert.deepEqual(empty.rows, [])
  const incomplete = debtPayoff([{ id: 'x', name: 'Missing payment', balance: 5000, annualRate: 10, minimumPayment: 0 }], 0, 'avalanche')
  assert.equal(incomplete.months, 0)
})

test('XIRR solves dated flows', () => {
  near(xirr([{ date: day('2025-01-01'), amount: -10000 }, { date: day('2026-01-01'), amount: 11000 }]), 0.1, 'ten percent over 365 days', 0.0005)
  near(xirr([{ date: day('2024-01-01'), amount: -10000 }, { date: day('2026-01-01'), amount: 12100 }]), 0.1, 'twenty-one percent over two years', 0.001)
  // 1,000 gain on 20,000 contributed half a year apart annualises to about 6.7%.
  near(xirr([{ date: day('2025-01-01'), amount: -10000 }, { date: day('2025-07-01'), amount: -10000 }, { date: day('2026-01-01'), amount: 21000 }]), 0.0668, 'two contributions', 0.001)
  assert.equal(xirr([{ date: day('2025-01-01'), amount: -10000 }]), null)
  assert.equal(xirr([{ date: day('2025-01-01'), amount: -10000 }, { date: day('2026-01-01'), amount: -1000 }]), null)
})
