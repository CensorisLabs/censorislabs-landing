import test from 'node:test'
import assert from 'node:assert/strict'
import { moneyCheckup, readinessLabel, isEmptyVault } from '../src/domain/checkup.ts'
import { DEFAULT_CATEGORIES, EMPTY_DATA, type Account, type AppData, type Tx } from '../src/domain/model.ts'

const TODAY = '2026-11-10'
let counter = 0

const tx = (overrides: Partial<Tx>): Tx => ({
  id: `t${++counter}`,
  date: '2026-11-02',
  merchant: 'Shop',
  category: 'Groceries',
  amount: 1000,
  type: 'expense',
  account: 'Bank',
  ...overrides,
})

const account = (overrides: Partial<Account> = {}): Account => ({
  id: `a${++counter}`,
  name: 'Bank',
  kind: 'Bank account',
  balance: 0,
  lastFour: '1234',
  tone: 'green',
  ...overrides,
})

const data = (overrides: Partial<AppData> = {}): AppData => ({
  ...structuredClone(EMPTY_DATA),
  categories: DEFAULT_CATEGORIES,
  ...overrides,
})

const status = (result: ReturnType<typeof moneyCheckup>, id: string) => result.actions.find(action => action.id === id)!.status

test('an empty vault still returns every step, led by the emergency fund', () => {
  const result = moneyCheckup(data(), [], TODAY)
  assert.equal(result.total, 10)
  assert.equal(result.hasData, false)
  assert.equal(result.next?.id, 'emergency')
  assert.equal(isEmptyVault(data()), true)
  // No cards is genuinely nothing to fix; an empty ledger cannot say anything about renewals.
  assert.equal(status(result, 'debt'), 'done')
  assert.equal(status(result, 'subscriptions'), 'todo')
})

test('three months of essentials counts as a finished emergency fund', () => {
  const months = ['2026-09', '2026-10', '2026-11']
  const transactions: Tx[] = []
  for (const month of months) {
    transactions.push(tx({ date: `${month}-01`, merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' }))
    transactions.push(tx({ date: `${month}-05`, category: 'Home', amount: 40000 }))
  }
  const result = moneyCheckup(data({ transactions, accounts: [account({ balance: 120000 })] }), [], TODAY)
  assert.equal(result.monthlyIncome, 100000)
  assert.equal(result.monthlyEssentials, 40000)
  assert.equal(result.emergencyMonths, 3)
  assert.equal(result.emergencyTarget, 120000)
  assert.equal(status(result, 'emergency'), 'done')
  assert.notEqual(result.next?.id, 'emergency')
})

test('part of a buffer reports in progress rather than done', () => {
  const transactions = [tx({ date: '2026-11-01', merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' }), tx({ date: '2026-11-05', category: 'Home', amount: 40000 })]
  const result = moneyCheckup(data({ transactions, accounts: [account({ balance: 60000 })] }), [], TODAY)
  assert.equal(result.emergencyMonths, 1.5)
  assert.equal(status(result, 'emergency'), 'doing')
})

test('income alone estimates essentials instead of dividing by zero', () => {
  const transactions = [tx({ date: '2026-11-01', merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' })]
  const result = moneyCheckup(data({ transactions }), [], TODAY)
  assert.equal(result.monthlyEssentials, 50000)
  assert.match(result.actions[0].detail, /estimated/i)
})

test('card utilisation decides the debt step', () => {
  const high = moneyCheckup(data({ accounts: [account({ kind: 'Credit card', balance: 60000, limit: 100000 })] }), [], TODAY)
  assert.equal(status(high, 'debt'), 'todo')
  const low = moneyCheckup(data({ accounts: [account({ kind: 'Credit card', balance: 20000, limit: 100000 })] }), [], TODAY)
  assert.equal(status(low, 'debt'), 'done')
  const loans = moneyCheckup(data({ accounts: [account({ kind: 'Loan', balance: 500000, limit: 500000 })] }), [], TODAY)
  assert.equal(status(loans, 'debt'), 'done')
})

test('manual steps only count when ticked, and raise readiness', () => {
  const before = moneyCheckup(data(), [], TODAY)
  const after = moneyCheckup(data(), ['insurance', 'nominee'], TODAY)
  assert.equal(status(before, 'insurance'), 'todo')
  assert.equal(status(after, 'insurance'), 'done')
  assert.ok(after.readiness > before.readiness)
  assert.equal(after.doneCount, before.doneCount + 2)
})

test('ten logged spending days finishes the tracking step', () => {
  const days = Array.from({ length: 10 }, (_, index) => tx({ date: `2026-10-${String(12 + index).padStart(2, '0')}`, amount: 200 }))
  const result = moneyCheckup(data({ transactions: days }), [], TODAY)
  assert.equal(result.trackedDays, 10)
  assert.equal(status(result, 'tracking'), 'done')
})

test('investing at 10% of income is measured from the ledger', () => {
  const transactions = [
    tx({ date: '2026-11-01', merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' }),
    tx({ date: '2026-11-03', merchant: 'Index fund SIP', category: 'Investments', amount: 12000 }),
  ]
  const result = moneyCheckup(data({ transactions }), [], TODAY)
  assert.ok(Math.abs(result.investRate - 0.12) < 1e-9)
  assert.equal(status(result, 'invest'), 'done')
})

test('surplus is income minus the average month of spending', () => {
  const transactions = [
    tx({ date: '2026-11-01', merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' }),
    tx({ date: '2026-11-04', category: 'Home', amount: 40000 }),
    tx({ date: '2026-11-06', category: 'Dining', amount: 30000 }),
  ]
  const result = moneyCheckup(data({ transactions }), [], TODAY)
  assert.equal(result.monthlySurplus, 30000)
})

test('readiness labels stay in plain language', () => {
  assert.equal(readinessLabel(0).label, 'Start at the top')
  assert.equal(readinessLabel(40).label, 'Getting started')
  assert.equal(readinessLabel(60).label, 'Almost steady')
  assert.equal(readinessLabel(90).label, 'Solid base')
})
