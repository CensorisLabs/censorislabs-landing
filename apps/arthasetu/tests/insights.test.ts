import assert from 'node:assert/strict'
import test from 'node:test'

import { buildInsights, INSIGHT_GROUPS } from '../src/domain/insights.ts'
import { DEFAULT_CATEGORIES, EMPTY_DATA, type AppData, type Tx } from '../src/domain/model.ts'

const tx = (over: Partial<Tx>): Tx => ({
  id: Math.random().toString(36).slice(2),
  date: '2026-11-02',
  merchant: 'Merchant',
  category: 'Dining',
  amount: 500,
  type: 'expense',
  account: 'HDFC',
  ...over,
})

const data: AppData = {
  ...EMPTY_DATA,
  categories: DEFAULT_CATEGORIES,
  budgets: { Dining: 1000, Home: 25000 },
  settings: { name: 'Asha' },
  transactions: [
    tx({ date: '2026-11-01', merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' }),
    tx({ date: '2026-10-01', merchant: 'Salary', category: 'Income', amount: 100000, type: 'income' }),
    tx({ date: '2026-11-01', merchant: 'Landlord', category: 'Home', amount: 20000 }),
    tx({ date: '2026-11-02', merchant: 'Swiggy', category: 'Dining', amount: 640 }),
    tx({ date: '2026-11-04', merchant: 'Amazon', category: 'Shopping', amount: 1299 }),
    tx({ date: '2026-11-04', merchant: 'Blinkit', category: 'Groceries', amount: 500 }),
    tx({ date: '2026-11-05', merchant: 'Blinkit', category: 'Groceries', amount: 500 }),
    tx({ date: '2026-11-06', merchant: 'Chai', category: 'Dining', amount: 120 }),
    tx({ date: '2026-10-15', merchant: 'Swiggy', category: 'Dining', amount: 900 }),
    tx({ date: '2026-09-10', merchant: 'Netflix', category: 'Entertainment', amount: 499 }),
    tx({ date: '2026-10-10', merchant: 'Netflix', category: 'Entertainment', amount: 499 }),
    tx({ date: '2026-11-10', merchant: 'Netflix', category: 'Entertainment', amount: 499 }),
  ],
  accounts: [
    { id: 'a', name: 'Savings', kind: 'Bank account', balance: 600000, lastFour: '1234', tone: 'green' },
    { id: 'b', name: 'Card', kind: 'Credit card', balance: 40000, lastFour: '9999', tone: 'blue' },
  ],
  holdings: [{ id: 'h', name: 'Index fund', type: 'equity', invested: 100000, value: 120000 }],
  mandates: [{ id: 'm', name: 'Broadband', amount: 999, nextRenewal: '2026-11-18' }],
}

const rows = buildInsights(data, '2026-11', new Date('2026-11-10T12:00:00'))
const value = (id: string) => rows.find(row => row.id === id)

test('insights cover every group with a value and a note', () => {
  assert.ok(rows.length >= 25)
  for (const row of rows) {
    assert.ok(INSIGHT_GROUPS.includes(row.group), `${row.id} has an unknown group`)
    assert.ok(row.value.length > 0, `${row.id} has no value`)
    assert.ok(row.note.length > 0, `${row.id} has no note`)
    assert.ok(!/NaN|undefined/.test(`${row.value} ${row.note}`), `${row.id} leaked an invalid value`)
  }
})

test('savings rate reflects income minus spending', () => {
  const rate = value('savings-rate')
  assert.ok(rate)
  // Income 1,00,000, spend 20,000 + 640 + 1,299 + 500 + 500 + 120 + 499.
  assert.equal(rate.value, '76.4%')
  assert.equal(rate.tone, 'good')
})

test('month-over-month change is reported against the previous month', () => {
  const change = value('mom')
  assert.ok(change)
  // Spending jumped from ₹1,399 in October to ₹23,558 in November.
  assert.equal(change.value, '1583.9%')
  assert.equal(change.tone, 'amber')
})

test('repeated charges within two days are flagged as duplicates', () => {
  const duplicates = value('duplicates')
  assert.ok(duplicates)
  assert.equal(duplicates.value, '2')
  assert.match(duplicates.note, /Blinkit/)
})

test('recurring payments need three months of stable amounts', () => {
  const recurring = value('recurring')
  assert.ok(recurring)
  assert.equal(recurring.value, '1')
  assert.match(recurring.note, /Netflix/)
})

test('no-spend days count the elapsed days of the current month', () => {
  const noSpend = value('no-spend')
  assert.ok(noSpend)
  // 1st to 10th, with spend on the 1st, 2nd, 4th, 5th, 6th and 10th.
  assert.equal(noSpend.value, '4/10')
})

test('bills inside the next fourteen days are listed', () => {
  const bills = value('bills')
  assert.ok(bills)
  assert.equal(bills.value, '1')
  assert.match(bills.note, /Broadband/)
})

test('net worth nets liabilities out of assets', () => {
  const net = value('networth')
  assert.ok(net)
  assert.equal(net.value, '₹5.6 L')
})

test('an empty vault renders placeholders instead of throwing', () => {
  const empty = buildInsights({ ...EMPTY_DATA }, '2026-11', new Date('2026-11-10T12:00:00'))
  assert.ok(empty.length > 0)
  for (const row of empty) {
    assert.ok(row.value.length > 0)
    assert.ok(!/NaN|undefined/.test(`${row.value} ${row.note}`), `${row.id} leaked an invalid value`)
  }
})
