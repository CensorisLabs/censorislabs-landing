import test from 'node:test'
import assert from 'node:assert/strict'
import {
  currentMonthKey,
  formatMonthLabel,
  formatTransactionDate,
  parseBankSms,
  parseTransactionDate,
  periodTotals,
  toMinorUnits,
  transactionMonthKey,
} from '../src/domain/transactions.ts'

test('report month uses the local calendar rather than a UTC date boundary', () => {
  const local = new Date(2026, 9, 31, 23, 45)
  assert.equal(currentMonthKey(local), '2026-10')
  assert.equal(formatMonthLabel('2026-10'), 'October 2026')
  assert.equal(transactionMonthKey('09 Oct 2026'), '2026-10')
})

test('transaction dates accept explicit ISO, day-first bank, and legacy display formats only', () => {
  assert.equal(parseTransactionDate('2026-10-08'), '2026-10-08')
  assert.equal(parseTransactionDate('08-10-26'), '2026-10-08')
  assert.equal(parseTransactionDate('09 Oct 2026'), '2026-10-09')
  assert.equal(parseTransactionDate('31-02-2026'), null)
  assert.equal(parseTransactionDate('not a date'), null)
  assert.equal(formatTransactionDate('2026-10-08'), '08 Oct 2026')
})

test('selected-period totals exclude other months and sum ledger values in paise', () => {
  const transactions = [
    { date: '2026-10-01', amount: 100.1, type: 'income' },
    { date: '2026-10-02', amount: 10.01, type: 'expense' },
    { date: '03 Oct 2026', amount: 20.02, type: 'expense' },
    { date: '2026-11-01', amount: 900, type: 'income' },
  ]
  assert.deepEqual(periodTotals(transactions, '2026-10'), { income: 100.1, expenses: 30.03, net: 70.07 })
  assert.deepEqual(periodTotals(transactions, '2026-09'), { income: 0, expenses: 0, net: 0 })
})

test('paise conversion preserves decimal strings and rejects ambiguous precision', () => {
  assert.equal(toMinorUnits('1,250.05'), 125005)
  assert.equal(toMinorUnits(0.30000000004), 30)
  assert.equal(toMinorUnits('12.345'), null)
  assert.equal(toMinorUnits('Infinity'), null)
})

test('bank-SMS preview extracts a dated debit but does not auto-save it', () => {
  const parsed = parseBankSms('Your A/c XX1234 is debited by Rs. 1,250.05 on 08-10-26 at UPI/Swiggy. Avl bal Rs. 3,18,450.')
  assert.deepEqual(parsed, {
    merchant: 'UPI/Swiggy', amount: 1250.05, category: 'Dining', date: '2026-10-08',
    type: 'expense', account: 'UPI / Bank SMS',
  })
})

test('bank-SMS preview leaves an unverified date blank and rejects ambiguous direction', () => {
  const parsed = parseBankSms('Your account was credited INR 500 from a client.')
  assert.equal(parsed?.type, 'income')
  assert.equal(parsed?.amount, 500)
  assert.equal(parsed?.date, null, 'the form must require the user to supply an absent date')
  assert.equal(parseBankSms('Payment Rs. 500'), null)
  assert.equal(parseBankSms('debited Rs. 500 and credited Rs. 500'), null)
})
