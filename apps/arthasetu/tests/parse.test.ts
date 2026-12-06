import assert from 'node:assert/strict'
import test from 'node:test'

import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS, todayKey } from '../src/domain/model.ts'
import { isHolding, isTx, parseAppData, serialiseAppData } from '../src/domain/parse.ts'

test('parseAppData fills defaults for an empty payload', () => {
  const data = parseAppData(null)
  assert.deepEqual(data.transactions, [])
  assert.deepEqual(data.accounts, [])
  assert.deepEqual(data.holdings, [])
  assert.deepEqual(data.budgets, {})
  assert.deepEqual(data.categories, DEFAULT_CATEGORIES)
  assert.deepEqual(data.settings, DEFAULT_SETTINGS)
})

test('parseAppData drops records with the wrong shape', () => {
  const data = parseAppData({
    transactions: [
      { id: 'ok', date: '2026-11-01', merchant: 'Cafe', category: 'Dining', amount: 100, type: 'expense', account: 'HDFC' },
      { id: 'bad-type', date: '2026-11-01', merchant: 'Cafe', category: 'Dining', amount: 100, type: 'transfer', account: 'HDFC' },
      { id: 'no-amount', date: '2026-11-01', merchant: 'Cafe', category: 'Dining', account: 'HDFC', type: 'expense' },
      null,
      'nope',
    ],
    accounts: [{ id: 'a', name: 'Savings', kind: 'Bank account', balance: 100, lastFour: '12', tone: 'purple' }],
    holdings: [{ id: 'h', name: 'Nifty', type: 'crypto', invested: 100, value: 120 }],
  })
  assert.equal(data.transactions.length, 1)
  assert.equal(data.transactions[0].id, 'ok')
  assert.equal(data.accounts.length, 1)
  assert.equal(data.accounts[0].tone, 'green')
  assert.equal(data.accounts[0].lastFour, '0012')
  assert.equal(data.holdings[0].type, 'other')
})

test('parseAppData migrates the legacy ledger shape', () => {
  const data = parseAppData({
    transactions: [{ id: 3, date: '09 Oct 2026', merchant: 'Cafe', category: 'Dining', amount: '-250.4', type: 'expense', account: 'HDFC' }],
  })
  const [migrated] = data.transactions
  assert.equal(migrated.id, '3')
  assert.equal(migrated.date, '2026-10-09')
  assert.equal(migrated.amount, 250.4)
})

test('parseAppData keeps stored budgets and discards unusable limits', () => {
  const data = parseAppData({ budgets: { Home: 3000, Dining: 0, Travel: -50, Shopping: '1200.6', Broken: 'many' } })
  assert.deepEqual(data.budgets, { Home: 3000, Shopping: 1201 })
})

test('parseAppData merges custom categories with the defaults once', () => {
  const data = parseAppData({
    categories: [
      { name: 'Pets', color: '#123456', group: 'wants' },
      { name: 'Home', color: '#000000', group: 'needs' },
      { name: '', color: '#000000', group: 'wants' },
    ],
  })
  assert.equal(data.categories[0].name, 'Pets')
  assert.equal(data.categories.filter(category => category.name === 'Home').length, 1)
  assert.equal(data.categories.filter(category => category.name === 'Home')[0].color, '#000000')
  assert.ok(data.categories.some(category => category.name === 'Dining'))
  assert.ok(!data.categories.some(category => category.name === ''))
})

test('parseAppData tolerates a damaged settings block', () => {
  assert.deepEqual(parseAppData({ settings: 'nope' }).settings, DEFAULT_SETTINGS)
  assert.equal(parseAppData({ settings: { name: 'Asha', theme: 'dark' } }).settings.name, 'Asha')
})

test('a normalised payload survives a serialise/parse round trip', () => {
  const raw = {
    transactions: [{ id: 'a', date: '1 Nov 2026', merchant: 'Swiggy', category: 'Dining', amount: 450, type: 'expense', account: 'HDFC', note: 'lunch' }],
    accounts: [{ id: 'acc', name: 'Savings', kind: 'Bank account', balance: 1000, lastFour: '1234', tone: 'blue' }],
    mandates: [{ id: 'm', name: 'Rent', amount: 20_000, nextRenewal: '01 Dec 2026' }],
    categories: [{ name: 'Pets', color: '#123456', group: 'wants' }],
    budgets: { Pets: 500 },
    holdings: [{ id: 'h', name: 'Index fund', type: 'equity', invested: 10_000, value: 12_500 }],
    settings: { name: 'Asha' },
  }
  const once = parseAppData(raw)
  const twice = parseAppData(serialiseAppData(once))
  assert.deepEqual(twice, once)
  assert.equal(once.transactions[0].note, 'lunch')
  assert.equal(once.mandates[0].nextRenewal, '2026-12-01')
})

test('date-less transactions fall back to today rather than failing', () => {
  const data = parseAppData({
    transactions: [{ id: 'x', date: 'garbage', merchant: 'Cafe', category: 'Dining', amount: 10, type: 'expense', account: 'HDFC' }],
    mandates: [{ id: 'm', name: 'Rent', amount: 1, nextRenewal: 'later' }],
  })
  assert.equal(data.transactions[0].date, todayKey())
  assert.equal(data.mandates[0].nextRenewal, todayKey())
})

test('type guards reject hostile values', () => {
  assert.equal(isTx({ id: 'a', date: '2026-11-01', merchant: 'x', category: 'y', amount: 1, type: 'expense', account: 'z' }), true)
  assert.equal(isTx({ id: {}, date: '2026-11-01', merchant: 'x', category: 'y', amount: 1, type: 'expense', account: 'z' }), false)
  assert.equal(isHolding({ id: 'h', name: 'n', type: 'gold', invested: 1, value: 1 }), true)
  assert.equal(isHolding({ id: 'h', name: 'n', invested: 'lots', value: 1 }), false)
  // An unknown asset class is kept and normalised, never dropped.
  assert.equal(isHolding({ id: 'h', name: 'n', type: 'crypto', invested: 1, value: 1 }), true)
  assert.equal(parseAppData({ holdings: [{ id: 'h', name: 'n', type: 'crypto', invested: 1, value: 2 }] }).holdings[0].type, 'other')
})
