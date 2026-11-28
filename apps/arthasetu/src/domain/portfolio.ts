// Cost basis for a locally entered portfolio.
//
// A holding is a list of dated buy lots and dated sales. Nothing here fetches a
// price: the current price is the one the holder types in, so every market value
// and unrealised figure is only as current as that entry, and the UI says so.
//
// Money is accumulated in paise so a long lot list cannot drift by fractions.
//
//   * FIFO sells the oldest lot first and realises against that lot's price.
//   * Weighted average keeps a running average over buys and realises each sale
//     against the average at the day of the sale.
// Both methods are reported, because Indian tax rules differ by asset class and
// neither number is "the" answer without knowing which rule applies.

import { fromMinorUnits, toMinorUnits } from './transactions.ts'

export type Lot = { id: string; date: string; units: number; price: number }
export type Sale = { id: string; date: string; units: number; price: number }
export type Holding = { id: string; name: string; price: number; lots: Lot[]; sales: Sale[] }

export type CostBasis = {
  units: number
  cost: number
  averageCost: number
  realised: number
  soldUnits: number
  proceeds: number
  costOfSold: number
}

export type Position = {
  units: number
  price: number
  marketValue: number
  fifo: CostBasis
  average: CostBasis
  unrealised: number
  unrealisedPercent: number | null
  realised: number
}

const paise = (value: number | string): number => toMinorUnits(value) ?? 0
const units = (value: number): number => Math.max(0, Number.isFinite(value) ? value : 0)
const sortKey = (date: string) => String(date).slice(0, 10)

export function holdingUnits(holding: Holding): number {
  const bought = (holding.lots || []).reduce((sum, lot) => sum + units(lot.units), 0)
  const sold = (holding.sales || []).reduce((sum, sale) => sum + units(sale.units), 0)
  return Math.max(0, Math.round((bought - sold) * 1e6) / 1e6)
}

/** Oldest lots first, then every sale consumes them in order. Selling more than
 * is held stops at the units actually held, so bad input cannot create a short
 * position or a negative cost. */
export function fifoBasis(holding: Holding): CostBasis {
  const lots = [...(holding.lots || [])]
    .filter(lot => units(lot.units) > 0)
    .sort((a, b) => sortKey(a.date).localeCompare(sortKey(b.date)))
    .map(lot => ({ units: units(lot.units), price: paise(lot.price), left: units(lot.units) }))
  const sales = [...(holding.sales || [])]
    .filter(sale => units(sale.units) > 0)
    .sort((a, b) => sortKey(a.date).localeCompare(sortKey(b.date)))
  let costOfSold = 0
  let proceeds = 0
  let soldUnits = 0
  for (const sale of sales) {
    let left = units(sale.units)
    for (const lot of lots) {
      if (left <= 0) break
      if (lot.left <= 0) continue
      const take = Math.min(left, lot.left)
      const cost = Math.round(take * lot.price)
      costOfSold += cost
      proceeds += Math.round(take * paise(sale.price))
      soldUnits += take
      lot.left -= take
      left -= take
    }
  }
  let remainingUnits = 0
  let remainingCost = 0
  for (const lot of lots) {
    remainingUnits += lot.left
    remainingCost += Math.round(lot.left * lot.price)
  }
  return {
    units: remainingUnits,
    cost: fromMinorUnits(remainingCost),
    averageCost: remainingUnits > 0 ? fromMinorUnits(Math.round(remainingCost / remainingUnits)) : 0,
    realised: fromMinorUnits(proceeds - costOfSold),
    soldUnits,
    proceeds: fromMinorUnits(proceeds),
    costOfSold: fromMinorUnits(costOfSold),
  }
}

/** Running weighted average across buys, with each sale realised at the average
 * in force on its date. Events on the same day are ordered buys before sales so
 * a same-day purchase is not sold at yesterday's average. */
export function averageBasis(holding: Holding): CostBasis {
  type Event = { date: string; kind: 0 | 1; units: number; price: number }
  const events: Event[] = [
    ...(holding.lots || []).filter(lot => units(lot.units) > 0).map(lot => ({ date: sortKey(lot.date), kind: 0 as const, units: units(lot.units), price: paise(lot.price) })),
    ...(holding.sales || []).filter(sale => units(sale.units) > 0).map(sale => ({ date: sortKey(sale.date), kind: 1 as const, units: units(sale.units), price: paise(sale.price) })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.kind - b.kind)
  let heldUnits = 0
  let heldCost = 0
  let realised = 0
  let soldUnits = 0
  let proceeds = 0
  let costOfSold = 0
  for (const event of events) {
    if (event.kind === 0) {
      heldUnits += event.units
      heldCost += Math.round(event.units * event.price)
      continue
    }
    const sell = Math.min(event.units, heldUnits)
    if (sell <= 0) continue
    const average = heldUnits > 0 ? heldCost / heldUnits : 0
    const cost = Math.round(sell * average)
    heldUnits -= sell
    heldCost -= cost
    soldUnits += sell
    costOfSold += cost
    proceeds += Math.round(sell * event.price)
    realised += Math.round(sell * event.price) - cost
  }
  return {
    units: heldUnits,
    cost: fromMinorUnits(Math.max(0, heldCost)),
    averageCost: heldUnits > 0 ? fromMinorUnits(Math.round(heldCost / heldUnits)) : 0,
    realised: fromMinorUnits(realised),
    soldUnits,
    proceeds: fromMinorUnits(proceeds),
    costOfSold: fromMinorUnits(costOfSold),
  }
}

export function position(holding: Holding): Position {
  const fifo = fifoBasis(holding)
  const average = averageBasis(holding)
  const price = paise(holding.price)
  const unitsHeld = holdingUnits(holding)
  const marketValue = fromMinorUnits(Math.round(unitsHeld * price))
  const unrealised = fromMinorUnits(Math.round(unitsHeld * price) - Math.round(paise(fifo.cost)))
  return {
    units: unitsHeld,
    price: fromMinorUnits(price),
    marketValue,
    fifo,
    average,
    unrealised,
    unrealisedPercent: fifo.cost > 0 ? unrealised / fifo.cost : null,
    realised: fifo.realised,
  }
}

export type AllocationRow = { id: string; name: string; value: number; percent: number }

/** Allocation by market value, largest first. Percentages are of the entered
 * portfolio only; cash or assets outside these holdings are not included. */
export function allocation(holdings: Holding[]): { rows: AllocationRow[]; total: number; topPercent: number | null; topName: string | null; hhi: number } {
  const rows = holdings
    .map(holding => ({ id: holding.id, name: holding.name, value: position(holding).marketValue }))
    .filter(row => row.value > 0)
  const total = rows.reduce((sum, row) => sum + paise(row.value), 0)
  const withShare = rows
    .map(row => ({ ...row, percent: total > 0 ? paise(row.value) / total * 100 : 0 }))
    .sort((a, b) => b.value - a.value)
  const hhi = withShare.reduce((sum, row) => sum + row.percent * row.percent, 0)
  return {
    rows: withShare,
    total: fromMinorUnits(total),
    topPercent: withShare[0]?.percent ?? null,
    topName: withShare[0]?.name ?? null,
    hhi,
  }
}

export function portfolioTotals(holdings: Holding[]) {
  let invested = 0
  let value = 0
  let realised = 0
  let unitsHeld = 0
  for (const holding of holdings) {
    const at = position(holding)
    invested += paise(at.fifo.cost)
    value += paise(at.marketValue)
    realised += paise(at.realised)
    unitsHeld += at.units > 0 ? 1 : 0
  }
  const unrealised = value - invested
  return {
    invested: fromMinorUnits(invested),
    value: fromMinorUnits(value),
    unrealised: fromMinorUnits(unrealised),
    unrealisedPercent: invested > 0 ? unrealised / invested : null,
    realised: fromMinorUnits(realised),
    count: unitsHeld,
  }
}
