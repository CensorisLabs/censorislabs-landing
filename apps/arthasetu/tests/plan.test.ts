import test from 'node:test'
import assert from 'node:assert/strict'
import { daysInMonth, planHistory, planVerdict, spendingPlan } from '../src/domain/plan.ts'
import type { Tx } from '../src/domain/model.ts'
import type { RecurringItem } from '../src/domain/recurring.ts'

const tx = (date: string, amount: number, type: Tx['type'] = 'expense', category = 'Groceries'): Tx => ({
  id: `${date}-${amount}-${type}`,
  date,
  merchant: 'Test',
  category,
  amount,
  type,
  account: 'Card',
})

const bill: RecurringItem = {
  key: 'broadband',
  merchant: 'Broadband',
  category: 'Utilities',
  amount: 1000,
  averageAmount: 1000,
  firstSeen: '2026-08-15',
  lastSeen: '2026-10-15',
  occurrences: 3,
  monthsSeen: 3,
  cadence: 'monthly',
  monthlyCost: 1000,
  annualCost: 12000,
  nextDue: '2026-11-15',
  daysUntilDue: 5,
  priceChange: 0,
  priceChangePct: 0,
  confidence: 'high',
  active: true,
}

test('daysInMonth handles February and a thirty-day month', () => {
  assert.equal(daysInMonth('2026-02'), 28)
  assert.equal(daysInMonth('2024-02'), 29)
  assert.equal(daysInMonth('2026-11'), 30)
})

test('the plan reserves unbudgeted spending, committed bills and unspent envelopes', () => {
  const plan = spendingPlan({
    transactions: [
      tx('2026-11-02', 100000, 'income', 'Income'),
      tx('2026-11-03', 5000, 'expense', 'Groceries'),
      tx('2026-11-04', 8000, 'expense', 'Dining'),
    ],
    budgets: { Groceries: 20000, Dining: 10000 },
    month: '2026-11',
    recurring: [bill],
    today: new Date('2026-11-10T12:00:00'),
  })
  assert.equal(plan.elapsedDays, 10)
  assert.equal(plan.daysLeft, 20)
  assert.equal(plan.spent, 13000)
  assert.equal(plan.plannedSpend, 30000)
  assert.equal(plan.committedBills, 1000)
  assert.equal(plan.remainingPlanned, 17000)
  assert.equal(plan.unbudgeted, 0)
  // 100000 − 13000 spent − 1000 bills − 17000 still planned in envelopes.
  assert.equal(plan.safeToSpend, 69000)
  assert.equal(plan.dailyAllowance, 3286)
  assert.equal(plan.projectedSpend, 39000)
  assert.equal(plan.projectedNet, 60000)
  // 1,300 a day against a plan of 1,033 a day.
  assert.equal(plan.ahead, true)
})

test('a bill already charged this month is not reserved twice', () => {
  const charged = { ...bill, lastSeen: '2026-11-03', nextDue: '2026-12-03' }
  const plan = spendingPlan({
    transactions: [tx('2026-11-02', 100000, 'income', 'Income'), tx('2026-11-03', 1000, 'expense', 'Utilities')],
    budgets: { Utilities: 2000 },
    month: '2026-11',
    recurring: [charged],
    today: new Date('2026-11-10T12:00:00'),
  })
  assert.equal(plan.committedBills, 0)
  assert.equal(plan.safeToSpend, 100000 - 1000 - 1000)
})

test('cancelled subscriptions free up their commitment', () => {
  const plan = spendingPlan({
    transactions: [tx('2026-11-02', 50000, 'income', 'Income')],
    budgets: {},
    month: '2026-11',
    recurring: [bill],
    decisions: { broadband: 'cancel' },
    today: new Date('2026-11-10T12:00:00'),
  })
  assert.equal(plan.committedBills, 0)
  assert.equal(plan.safeToSpend, 50000)
})

test('rows are ordered by how much of the envelope is gone', () => {
  const plan = spendingPlan({
    transactions: [tx('2026-11-03', 9000, 'expense', 'Dining'), tx('2026-11-04', 1000, 'expense', 'Groceries')],
    budgets: { Groceries: 20000, Dining: 10000 },
    month: '2026-11',
    today: new Date('2026-11-10T12:00:00'),
  })
  assert.deepEqual(plan.rows.map(row => row.category), ['Dining', 'Groceries'])
  assert.equal(plan.rows[0].ratio, 0.9)
  assert.equal(plan.rows[0].projected, 27000)
  assert.equal(plan.rows[0].over, false)
  // Exactly on pace, so not ahead yet.
  assert.equal(plan.ahead, false)
})

test('a past month is measured over the full month', () => {
  const plan = spendingPlan({
    transactions: [tx('2026-10-02', 40000, 'income', 'Income'), tx('2026-10-20', 12000, 'expense')],
    budgets: { Groceries: 20000 },
    month: '2026-10',
    today: new Date('2026-11-10T12:00:00'),
  })
  assert.equal(plan.elapsedDays, 31)
  assert.equal(plan.daysLeft, 0)
  assert.equal(plan.projectedSpend, 12000)
  assert.equal(plan.safeToSpend, 40000 - 12000 - 8000)
})

test('verdict copy reacts to overspending and to running hot', () => {
  const over = spendingPlan({
    transactions: [tx('2026-11-02', 10000, 'income', 'Income'), tx('2026-11-03', 12000)],
    budgets: { Groceries: 5000 },
    month: '2026-11',
    today: new Date('2026-11-10T12:00:00'),
  })
  assert.equal(planVerdict(over).tone, 'bad')
  assert.match(planVerdict(over).label, /Over the plan/)

  const empty = spendingPlan({ transactions: [], budgets: {}, month: '2026-11', today: new Date('2026-11-10T12:00:00') })
  assert.equal(planVerdict(empty).tone, 'amber')
})

test('history returns three months around the selected one', () => {
  const history = planHistory([tx('2026-10-05', 5000), tx('2026-11-05', 7000)], { Groceries: 10000 }, '2026-11')
  assert.deepEqual(history.map(row => row.month), ['2026-09', '2026-10', '2026-11'])
  assert.equal(history[1].spent, 5000)
  assert.equal(history[2].spent, 7000)
  assert.equal(history[2].planned, 10000)
  assert.equal(history[2].net, -7000)
})
