// Named snapshots of a plan, and a like-for-like comparison between two of them.
//
// A scenario stores the inputs it was saved with, never a stale set of results:
// every number on the comparison is recomputed from those inputs, so a change to
// a tax slab or a payoff rule updates old scenarios too, instead of leaving a
// saved figure that no longer matches what the app would say today.

import { amortization, debtPayoff, estimateTax, fireForecast } from './finance.ts'
import { portfolioTotals } from './portfolio.ts'
import type { PlanningState } from './planning.ts'

export type PlanningSnapshot = Omit<PlanningState, 'scenarios'>
export type SavedScenario = { id: string; name: string; savedAt: number; planning: PlanningSnapshot }

/** Strip the scenario list so a scenario never contains itself. */
export function snapshotOf(planning: PlanningState): PlanningSnapshot {
  const { scenarios: _scenarios, ...rest } = planning
  return rest
}

export function createScenario(planning: PlanningState, name: string, id: string, savedAt = Date.now()): SavedScenario {
  return { id, name: name.trim().slice(0, 60) || 'Untitled plan', savedAt, planning: snapshotOf(planning) }
}

export type ScenarioSummary = {
  portfolioValue: number
  invested: number
  taxNew: number
  taxOld: number
  emi: number | null
  emiMonths: number
  emiInterest: number
  debtMonths: number
  debtInterest: number
  debtFree: boolean
  fireYears: number | null
  fireTarget: number
  monthlySaving: number
}

export function scenarioSummary(planning: PlanningSnapshot): ScenarioSummary {
  const tax = estimateTax({ ...planning.tax })
  const buckets = planning.portfolio || { equity: 0, retirement: 0, gold: 0, cash: 0 }
  const holdings = portfolioTotals(planning.holdings || [])
  const invested = holdings.invested + (buckets.equity || 0) + (buckets.retirement || 0) + (buckets.gold || 0)
  const portfolioValue = holdings.value + (buckets.equity || 0) + (buckets.retirement || 0) + (buckets.gold || 0) + (buckets.cash || 0)

  const loan = planning.emi
  const schedule = loan && loan.principal > 0 ? amortization(loan.principal, loan.annualRate / 100, loan.months, loan.extraMonthly) : []
  const emi = schedule.length ? schedule[0].payment : null
  const emiInterest = schedule.reduce((sum, row) => sum + row.interest, 0)

  const payoff = debtPayoff(planning.debts || [], planning.debtExtra || 0, planning.debtStrategy === 'snowball' ? 'snowball' : 'avalanche')

  const fire = planning.fire || { monthlySaving: 0, monthlyExpenses: 0, annualReturn: 7, annualInflation: 6 }
  const forecast = fireForecast({ currentPortfolio: portfolioValue, ...fire })

  return {
    portfolioValue,
    invested,
    taxNew: tax.new.total,
    taxOld: tax.old.total,
    emi,
    emiMonths: schedule.length,
    emiInterest,
    debtMonths: payoff.months,
    debtInterest: payoff.totalInterest,
    debtFree: payoff.paidOff,
    // No expenses entered means no target to measure against; "reached" would be
    // a claim about a plan that has not said what it costs.
    fireYears: fire.monthlyExpenses > 0 && forecast.months !== null ? forecast.months / 12 : null,
    fireTarget: forecast.target,
    monthlySaving: fire.monthlySaving || 0,
  }
}

export type ComparisonRow = {
  key: keyof ScenarioSummary
  label: string
  kind: 'money' | 'months' | 'years'
  a: number | null
  b: number | null
  delta: number | null
}

const ROWS: Array<[keyof ScenarioSummary, string, 'money' | 'months' | 'years']> = [
  ['portfolioValue', 'Current portfolio value', 'money'],
  ['invested', 'Invested (cost of holdings)', 'money'],
  ['taxNew', 'Tax · new regime', 'money'],
  ['taxOld', 'Tax · old regime', 'money'],
  ['emi', 'Loan EMI', 'money'],
  ['emiInterest', 'Loan interest over the term', 'money'],
  ['debtMonths', 'Debt-free in', 'months'],
  ['debtInterest', 'Interest to clear debts', 'money'],
  ['fireYears', 'Years to your FIRE target', 'years'],
  ['monthlySaving', 'Monthly saving assumed', 'money'],
]

export function compareScenarios(a: ScenarioSummary, b: ScenarioSummary): ComparisonRow[] {
  return ROWS.map(([key, label, kind]) => {
    const left = a[key] as number | null
    const right = b[key] as number | null
    return {
      key,
      label,
      kind,
      a: Number.isFinite(left as number) ? left : null,
      b: Number.isFinite(right as number) ? right : null,
      delta: Number.isFinite(left as number) && Number.isFinite(right as number) ? (right as number) - (left as number) : null,
    }
  })
}
