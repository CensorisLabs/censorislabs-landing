import test from 'node:test'
import assert from 'node:assert/strict'
import { committedThisMonth, detectRecurring, recurringKey, recurringSummary } from '../src/domain/recurring.ts'
import type { Tx } from '../src/domain/model.ts'

const tx = (date: string, merchant: string, amount: number, category = 'Entertainment'): Tx => ({
  id: `${merchant}-${date}`,
  date,
  merchant,
  category,
  amount,
  type: 'expense',
  account: 'Card',
})

test('recurringKey collapses case, punctuation and reference tails', () => {
  assert.equal(recurringKey('Netflix India Pvt Ltd'), 'netflix')
  assert.equal(recurringKey('NETFLIX  ref 88213'), 'netflix')
  assert.equal(recurringKey('  Netflix.com  '), 'netflix')
})

test('detects a monthly subscription and its next due date', () => {
  const items = detectRecurring([
    tx('2026-08-05', 'Netflix', 649),
    tx('2026-09-05', 'Netflix', 649),
    tx('2026-10-05', 'Netflix', 649),
    tx('2026-11-05', 'Netflix', 649),
  ], '2026-11-10')
  assert.equal(items.length, 1)
  const [netflix] = items
  assert.equal(netflix.cadence, 'monthly')
  assert.equal(netflix.occurrences, 4)
  assert.equal(netflix.confidence, 'high')
  assert.equal(netflix.nextDue, '2026-12-05')
  assert.equal(netflix.daysUntilDue, 25)
  assert.equal(Math.round(netflix.monthlyCost), 649)
  assert.equal(Math.round(netflix.annualCost), 7788)
  assert.equal(netflix.active, true)
})

test('reports a price rise from the two most recent charges', () => {
  const [item] = detectRecurring([
    tx('2026-09-02', 'Spotify', 119),
    tx('2026-10-02', 'Spotify', 139),
    tx('2026-11-02', 'Spotify', 159),
  ], '2026-11-10')
  assert.equal(item.priceChange, 20)
  assert.ok(Math.abs(item.priceChangePct - 20 / 139) < 1e-9)
})

test('ignores one-off spending and irregular amounts', () => {
  const items = detectRecurring([
    tx('2026-09-10', 'Bookshop', 899),
    tx('2026-10-14', 'Bookshop', 450),
    tx('2026-11-20', 'Bookshop', 1200),
  ], '2026-11-25')
  assert.equal(items.length, 0)
})

test('recognises weekly and annual cadences', () => {
  const weekly = detectRecurring([
    tx('2026-11-01', 'Corner Cafe', 90),
    tx('2026-11-08', 'Corner Cafe', 90),
    tx('2026-11-15', 'Corner Cafe', 90),
  ], '2026-11-16')
  assert.equal(weekly[0].cadence, 'weekly')
  assert.equal(weekly[0].nextDue, '2026-11-22')

  const annual = detectRecurring([
    tx('2025-11-20', 'Domain Renewal', 1200),
    tx('2026-11-20', 'Domain Renewal', 1200),
  ], '2026-11-25')
  assert.equal(annual[0].cadence, 'annual')
  assert.equal(Math.round(annual[0].monthlyCost), 100)
})

test('a lapsing subscription is kept but marked inactive', () => {
  const [item] = detectRecurring([
    tx('2026-05-01', 'Gym', 1500, 'Health'),
    tx('2026-06-01', 'Gym', 1500, 'Health'),
    tx('2026-07-01', 'Gym', 1500, 'Health'),
  ], '2026-11-10')
  assert.equal(item.active, false)
  assert.equal(item.monthsSeen, 3)
})

test('summary totals keep and cancel choices separately', () => {
  const items = detectRecurring([
    tx('2026-09-05', 'Netflix', 600, 'Entertainment'),
    tx('2026-10-05', 'Netflix', 600, 'Entertainment'),
    tx('2026-11-05', 'Netflix', 600, 'Entertainment'),
    tx('2026-09-09', 'Cloud Storage', 200, 'Utilities'),
    tx('2026-10-09', 'Cloud Storage', 200, 'Utilities'),
    tx('2026-11-09', 'Cloud Storage', 200, 'Utilities'),
  ], '2026-11-10')
  const kept = recurringSummary(items)
  assert.equal(kept.count, 2)
  assert.equal(Math.round(kept.monthly), 800)
  assert.equal(Math.round(kept.annual), 9600)

  const cancelled = recurringSummary(items, { netflix: 'cancel' })
  assert.equal(Math.round(cancelled.monthly), 200)
  assert.equal(Math.round(cancelled.cancelledAnnual), 7200)
})

test('only unbilled recurring charges count as commitments for the month', () => {
  const items = detectRecurring([
    tx('2026-09-05', 'Netflix', 600),
    tx('2026-10-05', 'Netflix', 600),
    tx('2026-11-05', 'Netflix', 600),
    tx('2026-06-20', 'Insurance', 9000, 'Health'),
    tx('2026-07-20', 'Insurance', 9000, 'Health'),
  ], '2026-11-10')
  const committed = committedThisMonth(items, '2026-11')
  assert.equal(committed.length, 0)
  const nextMonth = committedThisMonth(items, '2026-12')
  assert.deepEqual(nextMonth.map(item => item.merchant), ['Netflix'])
})
