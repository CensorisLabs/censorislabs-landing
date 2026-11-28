import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allocation, averageBasis, fifoBasis, holdingUnits, portfolioTotals, position } from '../src/domain/portfolio.ts'

// Worked by hand from the lots below, so a change to the cost-basis rules fails
// here rather than silently changing someone's realised gain.
const holding = {
  id: 'h1',
  name: 'Index fund',
  price: 300,
  lots: [
    { id: 'l1', date: '2024-01-10', units: 10, price: 100 },
    { id: 'l2', date: '2024-06-10', units: 10, price: 200 },
  ],
  sales: [{ id: 's1', date: '2025-01-15', units: 5, price: 250 }],
}

test('units held are buys minus sells', () => {
  assert.equal(holdingUnits(holding), 15)
  assert.equal(holdingUnits({ ...holding, sales: [] }), 20)
})

test('FIFO sells the oldest lot first', () => {
  const basis = fifoBasis(holding)
  assert.equal(basis.units, 15)
  assert.equal(basis.cost, 2500) // 5 left at 100 plus 10 at 200
  assert.equal(basis.costOfSold, 500)
  assert.equal(basis.proceeds, 1250)
  assert.equal(basis.realised, 750)
  assert.equal(basis.averageCost, 166.67)
})

test('weighted average realises at the average in force on the sale date', () => {
  const basis = averageBasis(holding)
  assert.equal(basis.units, 15)
  assert.equal(basis.cost, 2250) // average 150 across both lots
  assert.equal(basis.averageCost, 150)
  assert.equal(basis.realised, 500) // 5 × (250 − 150)
})

test('a position values the remaining units at the entered price', () => {
  const at = position(holding)
  assert.equal(at.marketValue, 4500)
  assert.equal(at.unrealised, 2000) // 4500 − 2500 FIFO cost
  assert.equal(at.unrealisedPercent, 0.8)
  assert.equal(at.realised, 750)
})

test('selling more than is held never creates a short position', () => {
  const oversold = { ...holding, lots: [{ id: 'l', date: '2024-01-01', units: 5, price: 100 }], sales: [{ id: 's', date: '2024-02-01', units: 9, price: 150 }] }
  const basis = fifoBasis(oversold)
  assert.equal(basis.units, 0)
  assert.equal(basis.cost, 0)
  assert.equal(basis.soldUnits, 5)
  assert.equal(basis.realised, 250)
  assert.equal(averageBasis(oversold).units, 0)
})

test('a same-day buy is available to a same-day sale', () => {
  const sameDay = { id: 'h', name: 'Stock', price: 120, lots: [{ id: 'l', date: '2024-03-01', units: 10, price: 100 }], sales: [{ id: 's', date: '2024-03-01', units: 10, price: 120 }] }
  assert.equal(fifoBasis(sameDay).realised, 200)
  assert.equal(averageBasis(sameDay).realised, 200)
  assert.equal(holdingUnits(sameDay), 0)
})

test('nothing entered means nothing invented', () => {
  const empty = { id: 'e', name: 'Empty', price: 0, lots: [], sales: [] }
  const at = position(empty)
  assert.equal(at.marketValue, 0)
  assert.equal(at.unrealised, 0)
  assert.equal(at.unrealisedPercent, null)
  assert.deepEqual(allocation([]).rows, [])
  assert.equal(portfolioTotals([]).value, 0)
})

test('allocation is by market value and adds up to 100%', () => {
  const other = { id: 'h2', name: 'Gold ETF', price: 50, lots: [{ id: 'l', date: '2024-02-01', units: 10, price: 40 }], sales: [] }
  const result = allocation([holding, other])
  assert.equal(result.total, 5000)
  assert.deepEqual(result.rows.map(row => [row.name, Math.round(row.percent)]), [['Index fund', 90], ['Gold ETF', 10]])
  assert.equal(Math.round(result.rows.reduce((sum, row) => sum + row.percent, 0)), 100)
  assert.equal(result.topName, 'Index fund')
  assert.equal(result.hhi, 8200)
})

test('portfolio totals add the holdings together', () => {
  const other = { id: 'h2', name: 'Gold ETF', price: 50, lots: [{ id: 'l', date: '2024-02-01', units: 10, price: 40 }], sales: [] }
  const totals = portfolioTotals([holding, other])
  assert.equal(totals.invested, 2900) // 2500 FIFO cost + 400
  assert.equal(totals.value, 5000)
  assert.equal(totals.unrealised, 2100)
  assert.equal(totals.realised, 750)
  assert.equal(totals.count, 2)
})
