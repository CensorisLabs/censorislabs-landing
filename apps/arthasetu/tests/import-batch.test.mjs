import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createImportBatch, removeImportBatch } from '../src/domain/import-batch.ts'

const existing = [
  { id: 7, date: '2026-04-01', merchant: 'Coffee', category: 'Dining', amount: 120, type: 'expense', account: 'HDFC' },
  { id: 9, date: '2026-03-28', merchant: 'Salary', category: 'Income', amount: 50000, type: 'income', account: 'HDFC' },
]

const drafts = [
  { date: '2026-04-03', merchant: 'Swiggy', category: 'Dining', amount: 450, type: 'expense', account: 'HDFC' },
  { date: '2026-04-04', merchant: 'Acme', category: 'Income', amount: 90000, type: 'income', account: 'HDFC' },
]

test('committing a reviewed batch adds exactly the chosen rows with fresh ids', () => {
  const batch = createImportBatch(existing, drafts, 10)
  assert.equal(batch.created.length, 2)
  assert.deepEqual(batch.ids, [10, 11])
  assert.deepEqual(batch.ledger.slice(0, 2), batch.created)
  assert.deepEqual(batch.ledger.slice(2), existing)
  assert.equal(new Set(batch.ledger.map(row => row.id)).size, batch.ledger.length)
})

test('a commit of no rows leaves the ledger alone', () => {
  const before = structuredClone(existing)
  const batch = createImportBatch(existing, [], 10)
  assert.deepEqual(batch.ledger, existing)
  assert.deepEqual(batch.ids, [])
  assert.deepEqual(existing, before)
})

test('undo restores the previous ledger exactly', () => {
  const batch = createImportBatch(existing, drafts, 10)
  const undone = removeImportBatch(batch.ledger, batch.ids)
  assert.deepEqual(undone, existing)
})

test('undo only removes the batch it is given', () => {
  const batch = createImportBatch(existing, drafts, 10)
  const second = createImportBatch(batch.ledger, [{ date: '2026-04-05', merchant: 'Mint', category: 'Utilities', amount: 300, type: 'expense', account: 'HDFC' }], 20)
  const undone = removeImportBatch(second.ledger, second.ids)
  assert.deepEqual(undone, batch.ledger)
  assert.equal(undone.length, 4)
})
