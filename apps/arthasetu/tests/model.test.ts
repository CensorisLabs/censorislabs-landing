import assert from 'node:assert/strict'
import test from 'node:test'

import {
  accountTotals,
  budgetGroups,
  byCategory,
  compactMoney,
  csvOf,
  DEFAULT_CATEGORIES,
  money,
  monthTotals,
  monthlySeries,
  monthRange,
  normaliseDate,
  parseSms,
  percent,
  shiftDateKey,
  shiftMonth,
  todayKey,
  type Account,
  type Tx,
} from '../src/domain/model.ts'

const tx = (over: Partial<Tx>): Tx => ({
  id: 't1',
  date: '2026-11-04',
  merchant: 'Cafe',
  category: 'Dining',
  amount: 100,
  type: 'expense',
  account: 'HDFC',
  ...over,
})

test('money renders Indian grouping and keeps the sign', () => {
  assert.equal(money(1234.6), '₹1,235')
  assert.equal(money(0), '₹0')
  assert.equal(money(-500), '−₹500')
  assert.equal(money(Number.NaN), '₹0')
  assert.equal(money(12_34_567), '₹12,34,567')
})

test('compactMoney switches units at lakh and crore', () => {
  assert.equal(compactMoney(999), '₹999')
  assert.equal(compactMoney(1500), '₹1.5k')
  assert.equal(compactMoney(1_50_000), '₹1.50 L')
  assert.equal(compactMoney(2_50_00_000), '₹2.50 Cr')
  assert.equal(compactMoney(-1_50_000), '−₹1.50 L')
})

test('percent guards non-finite input', () => {
  assert.equal(percent(0.1234, 1), '12.3%')
  assert.equal(percent(Number.POSITIVE_INFINITY), '—')
})

test('normaliseDate migrates legacy labels and falls back to today', () => {
  assert.equal(normaliseDate('2026-10-09'), '2026-10-09')
  assert.equal(normaliseDate('9 Oct 2026'), '2026-10-09')
  assert.equal(normaliseDate('09 September 2026'), '2026-09-09')
  assert.equal(normaliseDate('not a date'), todayKey())
  assert.equal(normaliseDate(undefined), todayKey())
  assert.equal(normaliseDate('2026-13-45'), todayKey())
})

test('shiftMonth crosses year boundaries', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12')
  assert.equal(shiftMonth('2026-12', 1), '2027-01')
  assert.equal(shiftMonth('2026-11', 0), '2026-11')
})

test('monthRange ends on the given month', () => {
  assert.deepEqual(monthRange('2026-02', 3), ['2025-12', '2026-01', '2026-02'])
})

test('shiftDateKey clamps to the last day of a shorter month', () => {
  assert.equal(shiftDateKey('2026-01-31', 1), '2026-02-28')
  assert.equal(shiftDateKey('2026-01-31', 13), '2027-02-28')
  assert.equal(shiftDateKey('2026-03-15', -1), '2026-02-15')
})

test('monthTotals ignores other months and splits income from expense', () => {
  const txs = [
    tx({ id: 'a', amount: 5000, type: 'income', category: 'Income' }),
    tx({ id: 'b', amount: 1000, category: 'Home' }),
    tx({ id: 'c', amount: 500, category: 'Dining' }),
    tx({ id: 'd', amount: 999, date: '2026-10-31' }),
  ]
  const totals = monthTotals(txs, '2026-11')
  assert.equal(totals.income, 5000)
  assert.equal(totals.expense, 1500)
  assert.equal(totals.net, 3500)
  assert.equal(totals.count, 3)
  assert.ok(Math.abs(totals.savingsRate - 0.7) < 1e-9)
})

test('monthTotals reports a zero savings rate without income', () => {
  const totals = monthTotals([tx({})], '2026-11')
  assert.equal(totals.savingsRate, 0)
})

test('byCategory sums per category and sorts descending', () => {
  const rows = byCategory([
    tx({ id: 'a', category: 'Home', amount: 100 }),
    tx({ id: 'b', category: 'Dining', amount: 300 }),
    tx({ id: 'c', category: 'Home', amount: 50 }),
    tx({ id: 'd', category: 'Income', amount: 900, type: 'income' }),
  ])
  assert.deepEqual(rows, [
    { name: 'Dining', amount: 300 },
    { name: 'Home', amount: 150 },
  ])
})

test('budgetGroups applies 50/30/20 caps from real spending', () => {
  const groups = budgetGroups(
    [
      tx({ id: 'a', category: 'Groceries', amount: 1000 }),
      tx({ id: 'b', category: 'Dining', amount: 400 }),
      tx({ id: 'c', category: 'Investments', amount: 600 }),
      tx({ id: 'd', category: 'Mystery', amount: 100 }),
    ],
    DEFAULT_CATEGORIES,
    10_000,
  )
  const byKey = Object.fromEntries(groups.map(group => [group.key, group]))
  assert.equal(byKey.needs.used, 1000)
  assert.equal(byKey.needs.cap, 5000)
  assert.equal(byKey.wants.used, 500)
  assert.equal(byKey.wants.cap, 3000)
  assert.equal(byKey.savings.used, 600)
  assert.equal(byKey.savings.cap, 2000)
})

test('monthlySeries labels each month and keeps the order', () => {
  const series = monthlySeries(
    [tx({ id: 'a', date: '2026-10-02', amount: 70 }), tx({ id: 'b', amount: 100 })],
    ['2026-10', '2026-11'],
  )
  assert.deepEqual(series.map(point => point.label), ['Oct', 'Nov'])
  assert.deepEqual(series.map(point => point.expense), [70, 100])
})

test('accountTotals treats credit and loan accounts as liabilities', () => {
  const accounts: Account[] = [
    { id: 'a', name: 'Savings', kind: 'Bank account', balance: 50_000, lastFour: '1234', tone: 'green' },
    { id: 'b', name: 'Salary', kind: 'Bank account', balance: 25_000, lastFour: '5678', tone: 'blue' },
    { id: 'c', name: 'Card', kind: 'Credit card', balance: 10_000, lastFour: '9999', tone: 'blue' },
    { id: 'd', name: 'Home loan', kind: 'Loan', balance: 5_000, lastFour: '0000', tone: 'green' },
  ]
  const totals = accountTotals(accounts)
  assert.equal(totals.assets, 75_000)
  assert.equal(totals.liabilities, 15_000)
  assert.equal(totals.net, 60_000)
})

test('csvOf sorts newest first and escapes commas, quotes and newlines', () => {
  const csv = csvOf([
    tx({ id: 'a', date: '2026-11-01', merchant: 'Old', note: undefined }),
    tx({ id: 'b', date: '2026-11-05', merchant: 'Cafe, "the" corner', note: 'two\nlines' }),
  ])
  const lines = csv.split('\n')
  assert.equal(lines[0], 'date,type,merchant,category,account,amount,note')
  assert.ok(lines[1].startsWith('2026-11-05,expense,"Cafe, ""the"" corner"'), lines[1])
  assert.ok(csv.includes('"two\nlines"'), csv)
  assert.ok(csv.trimEnd().endsWith('2026-11-01,expense,Old,Dining,HDFC,100,'), csv)
})

test('parseSms reads a card spend', () => {
  const parsed = parseSms('Your HDFC Bank Card xx1234 was used for Rs.1,299.00 at AMAZON on 05 Nov 2026.')
  assert.ok(parsed)
  assert.equal(parsed.amount, 1299)
  assert.equal(parsed.type, 'expense')
  assert.equal(parsed.merchant, 'AMAZON')
  assert.equal(parsed.category, 'Shopping')
  assert.equal(parsed.date, '2026-11-05')
  assert.equal(parsed.account, '•••• 1234')
})

test('parseSms reads an incoming credit', () => {
  const parsed = parseSms('INR 25,000.50 credited to your account XX9876 from ACME CORP on 03/11/2026')
  assert.ok(parsed)
  assert.equal(parsed.amount, 25_000.5)
  assert.equal(parsed.type, 'income')
  assert.equal(parsed.merchant, 'ACME CORP')
  assert.equal(parsed.category, 'Income')
  assert.equal(parsed.date, '2026-11-03')
})

test('parseSms reads a UPI transfer and keeps the VPA', () => {
  const parsed = parseSms('Rs.199 debited from a/c XX4455 to VPA zomato@ybl on 04-11-2026')
  assert.ok(parsed)
  assert.equal(parsed.merchant, 'Zomato@ybl')
  assert.equal(parsed.category, 'Dining')
  assert.equal(parsed.date, '2026-11-04')
})

test('parseSms returns null without an amount', () => {
  assert.equal(parseSms('No amount here'), null)
  assert.equal(parseSms('Rs.0 debited'), null)
})
