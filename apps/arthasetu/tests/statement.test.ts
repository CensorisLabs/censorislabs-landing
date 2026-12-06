import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cleanMerchant,
  parseStatement,
  parseStatementAmount,
  parseStatementDate,
  rowsToTransactions,
  STATEMENT_SAMPLE,
} from '../src/domain/statement.ts'
import { DEFAULT_CATEGORIES, type Tx } from '../src/domain/model.ts'

const existing = (overrides: Partial<Tx> = {}): Tx => ({
  id: 'e1',
  date: '2026-10-03',
  merchant: 'Rent transfer',
  category: 'Home',
  amount: 35000,
  type: 'expense',
  account: 'Bank',
  ...overrides,
})

test('statement dates accept ISO, day-first numeric and named months', () => {
  assert.equal(parseStatementDate('2026-11-05'), '2026-11-05')
  assert.equal(parseStatementDate('05/11/2026'), '2026-11-05')
  assert.equal(parseStatementDate('5-11-26'), '2026-11-05')
  assert.equal(parseStatementDate('05 Nov 2026'), '2026-11-05')
  assert.equal(parseStatementDate('Nov 5, 2026'), '2026-11-05')
  assert.equal(parseStatementDate('31/02/2026'), '')
  assert.equal(parseStatementDate('not a date'), '')
})

test('amounts survive currency symbols, separators, brackets and Dr/Cr', () => {
  assert.equal(parseStatementAmount('1,240.50'), 1240.5)
  assert.equal(parseStatementAmount('₹1 234.50'), 1234.5)
  assert.equal(parseStatementAmount('(500)'), -500)
  assert.equal(parseStatementAmount('500 Dr'), -500)
  assert.equal(parseStatementAmount(''), null)
  assert.equal(parseStatementAmount('Balance'), null)
})

test('a header row with separate debit and credit columns is understood', () => {
  const csv = [
    'Date,Txn Date,Description,Debit,Credit,Balance',
    '05/11/2026,05/11/2026,Rent transfer,35000,,65000',
    '01/11/2026,01/11/2026,Salary credit,,120000,100000',
  ].join('\n')
  const result = parseStatement(csv, { categories: DEFAULT_CATEGORIES })
  assert.equal(result.rows.length, 2)
  assert.deepEqual(result.rows.map(row => row.type), ['income', 'expense'])
  assert.deepEqual(result.rows.map(row => row.amount), [120000, 35000])
  assert.equal(result.rows[0].date, '2026-11-01')
  assert.equal(result.rows[0].category, 'Income')
  assert.equal(result.rows[1].category, 'Home')
  assert.equal(result.skipped, 0)
})

test('semicolon-delimited exports are sniffed, not assumed to be commas', () => {
  const text = 'Date;Particulars;Amount\n05/11/2026;BigBasket;1240.50'
  const result = parseStatement(text, { categories: DEFAULT_CATEGORIES })
  assert.equal(result.delimiter, ';')
  assert.equal(result.rows.length, 1)
  assert.equal(result.rows[0].merchant, 'BigBasket')
  assert.equal(result.rows[0].category, 'Groceries')
})

test('tab-separated copies from a spreadsheet work too', () => {
  const text = 'Date\tDescription\tAmount\n05/11/2026\tUber\t261\n06/11/2026\tNetflix\t649'
  const result = parseStatement(text, { categories: DEFAULT_CATEGORIES })
  assert.equal(result.rows.length, 2)
  assert.deepEqual(result.rows.map(row => row.category), ['Transport', 'Entertainment'])
})

test('headerless pastes fall back to date, longest text and last number', () => {
  const text = ['05/11/2026', 'Uber ride to office', '261'].join(',') + '\n' + ['06/11/2026', 'Pharmacy', '480'].join(',')
  const result = parseStatement(text, { categories: DEFAULT_CATEGORIES })
  assert.equal(result.rows.length, 2)
  assert.equal(result.rows[0].merchant, 'Uber ride to office')
  assert.equal(result.rows[0].amount, 261)
  assert.equal(result.rows[1].category, 'Health')
})

test('unreadable lines are counted instead of imported silently', () => {
  const text = 'Date,Description,Amount\nnot a date,Thing,100\n05/11/2026,Fine,50'
  const result = parseStatement(text, { categories: DEFAULT_CATEGORIES })
  assert.equal(result.rows.length, 1)
  assert.equal(result.skipped, 1)
  assert.match(result.errors.join(' '), /1 line skipped/)
})

test('a statement missing its amount columns asks for them', () => {
  const result = parseStatement('Date,Description\n05/11/2026,Thing', { categories: DEFAULT_CATEGORIES })
  assert.equal(result.map, null)
  assert.match(result.errors.join(' '), /amount column/i)
})

test('entries already in the ledger are flagged and left out by default', () => {
  const result = parseStatement(STATEMENT_SAMPLE, { categories: DEFAULT_CATEGORIES, existing: [existing()] })
  const rent = result.rows.find(row => row.merchant === 'Rent transfer')!
  assert.equal(rent.duplicate, true)
  assert.equal(rent.include, false)
  assert.equal(result.duplicates, 1)
  const salary = result.rows.find(row => row.merchant === 'Salary credit')!
  assert.equal(salary.type, 'income')
})

test('repeats inside one paste only import once', () => {
  const text = 'Date,Description,Amount\n05/11/2026,Coffee,120\n05/11/2026,Coffee,120'
  const result = parseStatement(text, { categories: DEFAULT_CATEGORIES })
  assert.equal(result.rows.length, 2)
  assert.equal(result.rows[1].duplicate, true)
  assert.equal(rowsToTransactions(result.rows, 'Bank').length, 1)
})

test('merchant narration is cleaned of payment codes and long numbers', () => {
  assert.equal(cleanMerchant('UPI/SWIGGY/1234567890'), 'SWIGGY')
  assert.equal(cleanMerchant('  POS   AMAZON   RETAIL  '), 'AMAZON RETAIL')
  assert.equal(cleanMerchant('9876543210'), 'Bank entry')
})

test('reviewed rows become ledger transactions with the chosen account', () => {
  const result = parseStatement(STATEMENT_SAMPLE, { categories: DEFAULT_CATEGORIES })
  const tx = rowsToTransactions(result.rows, 'HDFC')
  assert.equal(tx.length, 3)
  assert.ok(tx.every(entry => entry.account === 'HDFC' && entry.id.startsWith('tx-')))
  assert.equal(tx[1].amount, 35000)
})

test('an empty paste explains itself instead of throwing', () => {
  const result = parseStatement('   \n  ')
  assert.equal(result.rows.length, 0)
  assert.match(result.errors[0], /Nothing to read/)
})
