import type { Debt } from './finance.ts'
import type { Holding } from './portfolio.ts'
import type { SavedScenario } from './scenarios.ts'

export type InvestmentFlow = { id: string; date: string; amount: number }
export type PlanningState = {
  flows: InvestmentFlow[]
  holdings: Holding[]
  scenarios: SavedScenario[]
  portfolio: { equity: number; retirement: number; gold: number; cash: number }
  cagr: { startValue: number; endValue: number; years: number }
  fire: { monthlySaving: number; monthlyExpenses: number; annualReturn: number; annualInflation: number }
  debts: Debt[]
  debtExtra: number
  debtStrategy: 'snowball' | 'avalanche'
  emi: { principal: number; annualRate: number; months: number; extraMonthly: number }
  health: { liquidBalance: number | null; essentialMonthlySpend: number; monthlyDebtPayments: number }
  tax: {
    salary: number
    age: number
    resident: boolean
    parentsSenior: boolean
    section80C: number
    healthSelf: number
    healthParents: number
    section24: number
    basicSalary: number
    dearnessAllowance: number
    hraReceived: number
    annualRent: number
    metro: boolean
  }
}

export const DEFAULT_PLANNING: PlanningState = {
  flows: [],
  holdings: [],
  scenarios: [],
  portfolio: { equity: 0, retirement: 0, gold: 0, cash: 0 },
  cagr: { startValue: 0, endValue: 0, years: 1 },
  fire: { monthlySaving: 0, monthlyExpenses: 0, annualReturn: 7, annualInflation: 6 },
  debts: [],
  debtExtra: 0,
  debtStrategy: 'avalanche',
  emi: { principal: 0, annualRate: 0, months: 180, extraMonthly: 0 },
  health: { liquidBalance: null, essentialMonthlySpend: 0, monthlyDebtPayments: 0 },
  tax: {
    salary: 0,
    age: 30,
    resident: true,
    parentsSenior: false,
    section80C: 0,
    healthSelf: 0,
    healthParents: 0,
    section24: 0,
    basicSalary: 0,
    dearnessAllowance: 0,
    hraReceived: 0,
    annualRent: 0,
    metro: false,
  },
}

const finiteNonNegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0

const isoDay = (value: unknown): string | null => {
  const text = String(value ?? '').slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && Number.isFinite(Date.parse(text)) ? text : null
}

/** Saved scenarios carry their own planning inputs. The nested read strips any
 *  scenario list before recursing, so a snapshot can never contain itself. */
function readScenarios(value: unknown): SavedScenario[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 20).flatMap(entry => {
    if (!entry || typeof entry !== 'object') return []
    const raw = entry as Partial<SavedScenario>
    if (typeof raw.id !== 'string' || typeof raw.name !== 'string' || !raw.planning || typeof raw.planning !== 'object') return []
    return [{ id: raw.id, name: raw.name.slice(0, 60), savedAt: Number.isFinite(raw.savedAt) ? Number(raw.savedAt) : Date.now(), planning: readPlanningState({ ...raw.planning, scenarios: undefined }) }]
  })
}

/** Older vaults have no holdings at all, so a missing list reads as empty
 * rather than invalidating the rest of the planning state. Invalid rows are
 * dropped individually, never promoted into a plausible-looking position. */
function readHoldings(value: unknown): Holding[] {
  if (!Array.isArray(value)) return []
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return []
    const raw = item as Partial<Holding>
    if (typeof raw.id !== 'string' || typeof raw.name !== 'string' || !finiteNonNegative(raw.price)) return []
    const readLegs = (legs: unknown) => (Array.isArray(legs) ? legs : []).flatMap(leg => {
      if (!leg || typeof leg !== 'object') return []
      const entry = leg as { id?: unknown; date?: unknown; units?: unknown; price?: unknown }
      const day = isoDay(entry.date)
      return typeof entry.id === 'string' && day && finiteNonNegative(entry.units) && entry.units > 0 && finiteNonNegative(entry.price) ? [{ id: entry.id, date: day, units: entry.units, price: entry.price }] : []
    })
    return [{ id: raw.id, name: raw.name, price: raw.price, lots: readLegs(raw.lots), sales: readLegs(raw.sales) }]
  })
}

export function readPlanningState(value: unknown): PlanningState {
  if (!value || typeof value !== 'object') return DEFAULT_PLANNING
  const raw = value as Partial<PlanningState>
  const portfolio = raw.portfolio || DEFAULT_PLANNING.portfolio
  const cagr = raw.cagr || DEFAULT_PLANNING.cagr
  const fire = raw.fire || DEFAULT_PLANNING.fire
  const health = raw.health || DEFAULT_PLANNING.health
  const tax = raw.tax || DEFAULT_PLANNING.tax
  const numbers = [portfolio.equity, portfolio.retirement, portfolio.gold, portfolio.cash, cagr.startValue, cagr.endValue, cagr.years, fire.monthlySaving, fire.monthlyExpenses, fire.annualReturn, fire.annualInflation, raw.debtExtra, raw.emi?.principal, raw.emi?.annualRate, raw.emi?.months, raw.emi?.extraMonthly, health.essentialMonthlySpend, health.monthlyDebtPayments, tax.salary, tax.age, tax.section80C, tax.healthSelf, tax.healthParents, tax.section24, tax.basicSalary, tax.dearnessAllowance, tax.hraReceived, tax.annualRent]
  if (!numbers.every(Number.isFinite)) return DEFAULT_PLANNING
  const flows = Array.isArray(raw.flows) ? raw.flows.filter(flow => flow && typeof flow.id === 'string' && typeof flow.date === 'string' && Number.isFinite(Date.parse(flow.date)) && Number.isFinite(flow.amount)) : []
  const debts = Array.isArray(raw.debts) ? raw.debts.filter(debt => debt && typeof debt.id === 'string' && typeof debt.name === 'string' && finiteNonNegative(debt.balance) && finiteNonNegative(debt.annualRate) && finiteNonNegative(debt.minimumPayment)) : []
  return {
    flows,
    holdings: readHoldings(raw.holdings),
    scenarios: readScenarios(raw.scenarios),
    portfolio: { equity: Math.max(0, portfolio.equity), retirement: Math.max(0, portfolio.retirement), gold: Math.max(0, portfolio.gold), cash: Math.max(0, portfolio.cash) },
    cagr: { startValue: Math.max(0, cagr.startValue), endValue: Math.max(0, cagr.endValue), years: Math.max(.01, cagr.years) },
    fire: { monthlySaving: Math.max(0, fire.monthlySaving), monthlyExpenses: Math.max(0, fire.monthlyExpenses), annualReturn: fire.annualReturn, annualInflation: fire.annualInflation },
    debts,
    debtExtra: Math.max(0, Number(raw.debtExtra) || 0),
    debtStrategy: raw.debtStrategy === 'snowball' ? 'snowball' : 'avalanche',
    emi: { principal: Math.max(0, raw.emi?.principal || 0), annualRate: Math.max(0, raw.emi?.annualRate || 0), months: Math.max(1, Math.min(1200, Math.floor(raw.emi?.months || 180))), extraMonthly: Math.max(0, raw.emi?.extraMonthly || 0) },
    health: { liquidBalance: health.liquidBalance === null || health.liquidBalance === undefined ? null : Math.max(0, health.liquidBalance), essentialMonthlySpend: Math.max(0, health.essentialMonthlySpend), monthlyDebtPayments: Math.max(0, health.monthlyDebtPayments) },
    tax: { salary: Math.max(0, tax.salary), age: Math.max(18, Math.min(100, Math.floor(tax.age))), resident: tax.resident !== false, parentsSenior: tax.parentsSenior === true, section80C: Math.max(0, tax.section80C), healthSelf: Math.max(0, tax.healthSelf), healthParents: Math.max(0, tax.healthParents), section24: Math.max(0, tax.section24), basicSalary: Math.max(0, tax.basicSalary), dearnessAllowance: Math.max(0, tax.dearnessAllowance), hraReceived: Math.max(0, tax.hraReceived), annualRent: Math.max(0, tax.annualRent), metro: tax.metro === true },
  }
}
