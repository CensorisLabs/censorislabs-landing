import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyQuotes,
  changeOver,
  formatQuote,
  indexStats,
  inferCurrency,
  latestQuote,
  marketRange,
  normalizeSymbol,
  parseQuoteImport,
  recordPrice,
  sparkline,
  targetHit,
  watchSummary,
  watchlistCsv,
  type Mover,
} from '../src/domain/markets.ts'
import type { WatchItem } from '../src/domain/model.ts'

const item = (overrides: Partial<WatchItem> = {}): WatchItem => ({
  id: 'watch-gspc',
  symbol: '^GSPC',
  name: 'S&P 500',
  currency: 'POINTS',
  history: [],
  ...overrides,
})

const series = (prices: number[], start = '2026-11-01'): WatchItem => {
  const base = new Date(`${start}T12:00:00`)
  let current = item()
  prices.forEach((price, index) => {
    const date = new Date(base.getTime() + index * 86_400_000)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    current = recordPrice(current, price, key)
  })
  return current
}

test('symbols are normalised and currencies inferred from the suffix', () => {
  assert.equal(normalizeSymbol(' aapl '), 'AAPL')
  assert.equal(normalizeSymbol('brk.b'), 'BRK.B')
  assert.equal(normalizeSymbol('^gspc'), '^GSPC')
  assert.equal(inferCurrency('^GSPC'), 'POINTS')
  assert.equal(inferCurrency('RELIANCE.NS'), 'INR')
  assert.equal(inferCurrency('AAPL'), 'USD')
})

test('prices format per currency', () => {
  assert.equal(formatQuote(6502.14, 'POINTS'), '6,502.14')
  assert.equal(formatQuote(189.4, 'USD'), '$189.40')
  assert.equal(formatQuote(1450.5, 'INR'), '₹1,450.50')
})

test('recording a price replaces the same day and keeps history sorted', () => {
  let value = item()
  value = recordPrice(value, 6500, '2026-11-03')
  value = recordPrice(value, 6400, '2026-11-01')
  value = recordPrice(value, 6550, '2026-11-03')
  assert.deepEqual(value.history.map(point => [point.date, point.price]), [['2026-11-01', 6400], ['2026-11-03', 6550]])
  assert.equal(value.history.length, 2)
})

test('recording rejects nonsense prices', () => {
  const value = recordPrice(item(), -5, '2026-11-01')
  assert.equal(value.history.length, 0)
  assert.equal(recordPrice(item(), Number.NaN).history.length, 0)
})

test('latest quote reports the move against the previous close', () => {
  const value = series([6500, 6400, 6550])
  const quote = latestQuote(value, '2026-11-04')
  assert.equal(quote.price, 6550)
  assert.equal(quote.previous, 6400)
  assert.equal(quote.change, 150)
  assert.ok(Math.abs(quote.changePct - 150 / 6400) < 1e-9)
  assert.equal(quote.staleDays, 1)
})

test('an empty watchlist entry has no quote instead of a zero price', () => {
  const quote = latestQuote(item())
  assert.equal(quote.price, null)
  assert.equal(quote.change, 0)
  assert.equal(quote.staleDays, null)
})

test('change over a window uses the closest close on or before the cutoff', () => {
  const value = series([6000, 6100, 6200, 6300, 6400, 6500, 6600, 6700, 6800, 6900], '2026-10-01')
  const week = changeOver(value, 7)
  assert.ok(week)
  assert.equal(week?.from, '2026-10-03')
  assert.equal(week?.to, '2026-10-10')
  assert.equal(week?.absolute, 700)
  assert.equal(changeOver(item(), 7), null)
})

test('range and sparkline describe the recorded window', () => {
  const value = series([6410, 6550, 6380, 6620])
  const range = marketRange(value)
  assert.equal(range?.high, 6620)
  assert.equal(range?.low, 6380)
  assert.ok(range && range.spreadPct > 0.03)
  assert.deepEqual(sparkline(value, 2), [6380, 6620])
})

test('alerts fire in the saved direction only', () => {
  const above = series([6400, 6600], '2026-11-01')
  assert.equal(targetHit({ ...above, target: 6500, targetDirection: 'above' }), 'above')
  assert.equal(targetHit({ ...above, target: 6500, targetDirection: 'below' }), null)
  assert.equal(targetHit({ ...above, target: 6500 }), 'above')
  assert.equal(targetHit({ ...above, target: 7000 }), null)
  assert.equal(targetHit(series([6600, 6400], '2026-11-01')), null)
})

test('the import reader handles commas, tabs and the broker copy form', () => {
  const rows = parseQuoteImport(`symbol,price,date,name
AAPL,189.40
RELIANCE.NS\t2890.5\t2026-11-07\tReliance
^GSPC 6612.75
# a comment
bad line
`)
  assert.equal(rows[0].symbol, 'AAPL')
  assert.equal(rows[0].price, 189.4)
  assert.equal(rows[0].currency, 'USD')
  assert.equal(rows[1].date, '2026-11-07')
  assert.equal(rows[1].name, 'Reliance')
  assert.equal(rows[2].symbol, '^GSPC')
  assert.equal(rows[2].price, 6612.75)
  assert.equal(rows.length, 4)
  assert.equal(Boolean(rows[3].error), true)
})

test('importing updates known symbols and adds new ones', () => {
  const existing = [series([6500, 6550])]
  const result = applyQuotes(existing, parseQuoteImport('^GSPC,6600,2026-11-05\nAAPL,189.4,2026-11-05\nINFY.NS,1450,2026-11-05'), '2026-11-05')
  assert.equal(result.updated, 1)
  assert.equal(result.added, 2)
  assert.equal(result.items.length, 3)
  const gspc = result.items.find(entry => entry.symbol === '^GSPC')
  assert.equal(gspc?.history.at(-1)?.price, 6600)
  const infy = result.items.find(entry => entry.symbol === 'INFY.NS')
  assert.equal(infy?.currency, 'INR')
  assert.equal(infy?.name, 'INFY.NS')
})

test('summary counts movers, alerts and the latest update', () => {
  const up = { ...series([6400, 6550]), id: 'up', symbol: 'UP', name: 'Up Ltd', currency: 'USD' as const }
  const down = { ...series([100, 96]), id: 'down', symbol: 'DOWN', name: 'Down Ltd', currency: 'USD' as const }
  const flat = item({ id: 'flat', symbol: 'FLAT', history: [{ date: '2026-11-01', price: 50 }] })
  const summary = watchSummary([up, down, flat, item()])
  assert.equal(summary.count, 4)
  assert.equal(summary.priced, 3)
  assert.equal(summary.gainers, 1)
  assert.equal(summary.losers, 1)
  assert.equal(summary.best?.item.symbol, 'UP')
  assert.equal(summary.worst?.item.symbol, 'DOWN')
  assert.equal(summary.lastUpdated, '2026-11-02')
  assert.equal(summary.alerts, 0)
})

test('index stats package the S&P 500 card numbers', () => {
  const value = { ...series([6200, 6300, 6400, 6500, 6600], '2026-10-01') }
  const stats = indexStats(value)
  assert.equal(stats?.level, 6600)
  assert.equal(stats?.dayChange, 100)
  assert.ok(stats?.range)
  assert.equal(indexStats(item()), null)
})

test('CSV export includes one row per recorded close', () => {
  const csv = watchlistCsv([series([6500, 6550])])
  const lines = csv.split('\n')
  assert.equal(lines[0], 'symbol,name,date,price,currency')
  assert.equal(lines.length, 3)
  assert.match(lines[1], /^\^GSPC,S&P 500,2026-11-01,6500,POINTS$/)
})

test('movers are ordered by percentage move', () => {
  const a = { ...series([100, 110]), id: 'a', symbol: 'A', name: 'A', currency: 'USD' as const }
  const b = { ...series([100, 105]), id: 'b', symbol: 'B', name: 'B', currency: 'USD' as const }
  const summary = watchSummary([b, a])
  assert.equal((summary.best as Mover).item.symbol, 'A')
})
