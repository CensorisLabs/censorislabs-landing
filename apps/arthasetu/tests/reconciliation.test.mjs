import test from 'node:test'
import assert from 'node:assert/strict'
import {
  checkStatementBalance,
  parseCsvText,
  parseStatementDate,
  previewStatementRows,
  unmatchedExceptions,
} from '../src/domain/reconciliation.ts'

const mapping = { date: 0, payee: 1, amount: null, debit: 2, credit: 3, account: 4, category: null }

test('CSV parser preserves quoted commas, escaped quotes, and embedded newlines', () => {
  assert.deepEqual(parseCsvText('Date,Payee,Amount\r\n2026-10-01,"Cafe, South","10.50"\r\n2026-10-02,"The ""Book"" Shop",20'), [
    ['Date', 'Payee', 'Amount'],
    ['2026-10-01', 'Cafe, South', '10.50'],
    ['2026-10-02', 'The "Book" Shop', '20'],
  ])
  assert.throws(() => parseCsvText('Date,Payee\n"unfinished'), /quoted field/)
})

test('explicit date mapping prevents DMY and MDY ambiguity', () => {
  assert.equal(parseStatementDate('03/04/2026', 'DMY'), '2026-04-03')
  assert.equal(parseStatementDate('03/04/2026', 'MDY'), '2026-03-04')
  assert.equal(parseStatementDate('2026-04-03', 'ISO'), '2026-04-03')
  assert.equal(parseStatementDate('03/04/2026', 'ISO'), null)
})

test('preview row numbers match CSV records with and without a header', () => {
  const withHeader = previewStatementRows([['2026-10-08', 'Cafe', '10', '', 'Current']], mapping, 'ISO')
  const withoutHeader = previewStatementRows([['2026-10-08', 'Cafe', '10', '', 'Current']], mapping, 'ISO', [], 'negative-expense', 1)
  assert.equal(withHeader[0].rowNumber, 2)
  assert.equal(withoutHeader[0].rowNumber, 1)
})

test('separate debit and credit columns become signed ledger types with explicit dates', () => {
  const preview = previewStatementRows([
    ['08/10/2026', 'UPI/Swiggy, Inc.', '1,250.05', '', 'Current'],
    ['09/10/2026', 'Client payment', '', '25,000.00', 'Current'],
  ], mapping, 'DMY')
  assert.equal(preview[0].draft?.date, '2026-10-08')
  assert.equal(preview[0].draft?.type, 'expense')
  assert.equal(preview[0].draft?.amount, 1250.05)
  assert.equal(preview[1].draft?.type, 'income')
  assert.equal(preview[1].draft?.amount, 25000)
})

test('negative values in separate debit and credit columns reverse their accounting direction', () => {
  const preview = previewStatementRows([
    ['08/10/2026', 'Refund', '-15.00', '', 'Current'],
    ['09/10/2026', 'Reversal', '', '-20.00', 'Current'],
  ], mapping, 'DMY')
  assert.equal(preview[0].draft?.type, 'income')
  assert.equal(preview[0].draft?.amount, 15)
  assert.equal(preview[1].draft?.type, 'expense')
  assert.equal(preview[1].draft?.amount, 20)
})

test('signed amount convention is explicit and unrelated payees are not match suggestions', () => {
  const signedMapping = { date: 0, payee: 1, amount: 2, debit: null, credit: null, account: null, category: null }
  const existing = [{ id: 1, date: '2026-10-08', merchant: 'Salary', category: 'Income', amount: 500, type: 'income', account: 'Current' }]
  const positiveExpense = previewStatementRows([['08/10/2026', 'Salary', '-500']], signedMapping, 'DMY', existing, 'positive-expense')
  const unrelated = previewStatementRows([['08/10/2026', 'Cafe', '500']], signedMapping, 'DMY', existing, 'positive-expense')
  assert.equal(positiveExpense[0].draft?.type, 'income')
  assert.equal(unrelated[0].matches.length, 0)
})

test('duplicate warnings cover existing ledger rows and repeats in the same file', () => {
  const existing = [{ id: 'old', date: '2026-10-08', merchant: 'UPI Swiggy', category: 'Dining', amount: 1250.05, type: 'expense', account: 'Current' }]
  const preview = previewStatementRows([
    ['08/10/2026', 'UPI/Swiggy', '1,250.05', '', 'Current'],
    ['08/10/2026', 'UPI Swiggy', '1,250.05', '', 'Current'],
  ], mapping, 'DMY', existing)
  assert.equal(preview[0].status, 'duplicate')
  assert.equal(preview[1].status, 'duplicate')
  assert.equal(preview[0].draft?.amount, 1250.05, 'the duplicate remains visible in the preview')
})

test('match suggestions use nearby date, amount, and direction; exceptions remain inspectable', () => {
  const existing = [{ id: 1, date: '2026-10-09', merchant: 'UPI Swiggy', category: 'Dining', amount: 1250.05, type: 'expense', account: 'Current' }]
  const preview = previewStatementRows([
    ['08/10/2026', 'UPI/Swiggy', '1,250.05', '', 'Current'],
    ['invalid', 'No date', '20', '', 'Current'],
  ], mapping, 'DMY', existing)
  assert.equal(preview[0].status, 'ready')
  assert.equal(preview[0].matches[0].id, 1)
  assert.equal(preview[1].status, 'error')
  assert.equal(unmatchedExceptions(preview).length, 2, 'possible matches as well as invalid rows need review')
})

test('statement opening/closing balance reconciles to ready rows within one paisa', () => {
  const preview = previewStatementRows([
    ['08/10/2026', 'Salary', '', '50.00', 'Current'],
    ['08/10/2026', 'Groceries', '20.00', '', 'Current'],
  ], mapping, 'DMY')
  const result = checkStatementBalance('1,000.00', '1,030.00', preview)
  assert.equal(result.valid, true)
  assert.equal(result.balanced, true)
  assert.equal(result.differenceMinor, 0)
  assert.equal(checkStatementBalance('bad', '1,030', preview).valid, false)
})
