import { test } from 'node:test'
import assert from 'node:assert/strict'
import { balanceSheet, cashFlowStatement, incomeStatement, periodForMonths, trialBalance } from '../src/domain/statements.ts'

const ledger = [
  { id: 1, date: '2026-04-03', merchant: 'Acme Payroll', category: 'Income', amount: 90000, type: 'income', account: 'HDFC' },
  { id: 2, date: '2026-04-05', merchant: 'BigBasket', category: 'Groceries', amount: 2500, type: 'expense', account: 'HDFC' },
  { id: 3, date: '2026-04-06', merchant: 'Cafe', category: 'Dining', amount: 750.5, type: 'expense', account: 'Card', splits: [{ category: 'Dining', amount: 500 }, { category: 'Entertainment', amount: 250.5 }] },
  { id: 4, date: '2026-04-30', merchant: 'Atm withdrawal', category: 'Transfers', amount: 10000, type: 'expense', account: 'HDFC' },
  { id: 5, date: '2026-05-02', merchant: 'May rent', category: 'Home', amount: 1200, type: 'expense', account: 'HDFC' },
  { id: 6, date: '2026-03-31', merchant: 'March dinner', category: 'Dining', amount: 999, type: 'expense', account: 'HDFC' },
]

const april = periodForMonths('2026-04')

test('a period covers whole months and stays inside them', () => {
  assert.deepEqual(april, { from: '2026-04-01', to: '2026-04-30' })
  assert.deepEqual(periodForMonths('2026-04', '2026-05'), { from: '2026-04-01', to: '2026-05-31' })
  assert.deepEqual(periodForMonths('2026-02'), { from: '2026-02-01', to: '2026-02-28' })
  assert.deepEqual(periodForMonths('2026-05', '2026-04'), { from: '2026-04-01', to: '2026-05-31' })
})

test('the income statement totals the period and leaves transfers out', () => {
  const statement = incomeStatement(ledger, april)
  assert.equal(statement.totalIncome, 90000)
  assert.equal(statement.totalExpenses, 3250.5)
  assert.equal(statement.net, 86749.5)
  assert.equal(statement.transfersExcluded, 10000)
  assert.deepEqual(statement.expenses.map(line => line.label).sort(), ['Dining', 'Entertainment', 'Groceries'])
  const dining = statement.expenses.find(line => line.label === 'Dining')
  assert.equal(dining.amount, 500)
  assert.equal(statement.count, 4)
})

test('cash flow reports what moved in and out, transfers included but named', () => {
  const statement = cashFlowStatement(ledger, april)
  assert.equal(statement.totalIn, 90000)
  assert.equal(statement.totalOut, 13250.5)
  assert.equal(statement.net, 76749.5)
  assert.equal(statement.outflows.find(line => line.label === 'Transfers between your accounts').amount, 10000)
  assert.deepEqual(statement.months, [{ month: '2026-04', inflow: 90000, outflow: 13250.5, net: 76749.5 }])
})

test('the trial balance ties debits to credits', () => {
  const statement = trialBalance(ledger, april)
  assert.equal(statement.balanced, true)
  assert.equal(statement.totalDebit, statement.totalCredit)
  const hdfc = statement.rows.find(row => row.kind === 'account' && row.label === 'HDFC')
  assert.equal(hdfc.debit, 90000)
  assert.equal(hdfc.credit, 12500)
  const groceries = statement.rows.find(row => row.kind === 'category' && row.label === 'Groceries')
  assert.equal(groceries.debit, 2500)
  assert.equal(statement.rows.filter(row => row.kind === 'account').length, 2)
})

test('the balance sheet rolls entered balances back to the period end', () => {
  const accounts = [
    { name: 'HDFC', kind: 'Savings', balance: 50000 },
    { name: 'Card', kind: 'Credit card', balance: 12000 },
  ]
  const sheet = balanceSheet(accounts, ledger, april)
  // Only the May rent fell after 30 April, so April's HDFC balance is 1200 higher.
  assert.equal(sheet.totalAssets, 51200)
  assert.equal(sheet.totalLiabilities, 12000)
  assert.equal(sheet.equity, 39200)
  assert.equal(sheet.periodNet, 86749.5)
})
