import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareScenarios, createScenario, scenarioSummary, snapshotOf } from '../src/domain/scenarios.ts'
import { fireForecast } from '../src/domain/finance.ts'
import { DEFAULT_PLANNING, readPlanningState } from '../src/domain/planning.ts'

const near = (actual, expected, label, tolerance = 0.5) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected}, got ${actual}`)
}

const base = () => ({
  ...DEFAULT_PLANNING,
  portfolio: { equity: 300000, retirement: 200000, gold: 50000, cash: 25000 },
  holdings: [{ id: 'h1', name: 'Index fund', price: 300, lots: [{ id: 'l1', date: '2024-01-10', units: 10, price: 100 }], sales: [] }],
  tax: { ...DEFAULT_PLANNING.tax, salary: 2000000 },
  debts: [{ id: 'd1', name: 'Card', balance: 100000, annualRate: 24, minimumPayment: 5000 }],
  emi: { principal: 500000, annualRate: 9, months: 60, extraMonthly: 0 },
  fire: { monthlySaving: 50000, monthlyExpenses: 50000, annualReturn: 0, annualInflation: 0 },
})

test('a scenario keeps inputs and never nests other scenarios', () => {
  const planning = { ...base(), scenarios: [createScenario(base(), 'Old plan', 'x')] }
  const saved = createScenario(planning, 'New plan', 'y')
  assert.equal(saved.name, 'New plan')
  assert.equal('scenarios' in saved.planning, false)
  assert.equal('scenarios' in snapshotOf(planning), false)
  assert.equal(saved.planning.tax.salary, 2000000)
})

test('the summary recomputes every figure from the saved inputs', () => {
  const summary = scenarioSummary(base())
  // holdings market value 300 × 10 = 3,000, then equity 3L + retirement 2L + gold 50k + cash 25k
  assert.equal(summary.portfolioValue, 578000)
  assert.equal(summary.invested, 551000) // FIFO cost 1,000 plus equity, retirement and gold; cash is not invested
  near(summary.taxNew, 192400, 'new-regime tax on 20 lakh', 1)
  near(summary.taxOld, 413400, 'old-regime tax on 20 lakh', 1)
  near(summary.emi, 10379, 'EMI on 5 lakh at 9% for 60 months', 2)
  assert.equal(summary.emiMonths, 60)
  assert.equal(summary.debtMonths, 26)
  assert.equal(summary.debtFree, true)
  // Zero real return: 15,000,000 target minus the 578,000 already invested, then
  // 50,000 a month, so 289 months rather than a clean 25 years.
  near(summary.fireYears, 289 / 12, 'years to target', 0.01)
})

test('an empty plan summarises to zeros rather than NaN', () => {
  const summary = scenarioSummary({ ...DEFAULT_PLANNING })
  assert.equal(summary.portfolioValue, 0)
  assert.equal(summary.taxNew, 0)
  assert.equal(summary.emi, null)
  assert.equal(summary.debtMonths, 0)
  assert.equal(summary.fireYears, null) // no expenses, no saving
})

test('comparison rows carry both values and a signed difference', () => {
  const a = scenarioSummary(base())
  const b = scenarioSummary({ ...base(), tax: { ...DEFAULT_PLANNING.tax, salary: 1200000 }, debts: [] })
  const rows = compareScenarios(a, b)
  const tax = rows.find(row => row.key === 'taxNew')
  assert.ok(tax)
  assert.equal(tax.kind, 'money')
  assert.ok(tax.delta < 0, 'lower salary must lower the tax bill')
  near(tax.delta, -192400, 'delta equals B minus A: 12 lakh taxable pays no new-regime tax', 1)
  const debt = rows.find(row => row.key === 'debtMonths')
  assert.equal(debt.b, 0)
  assert.equal(debt.delta, -26)
  assert.ok(rows.every(row => !Number.isNaN(row.delta ?? 0)))
})

test('a missing figure compares as null, not zero', () => {
  const a = scenarioSummary({ ...DEFAULT_PLANNING })
  const b = scenarioSummary(base())
  const emi = compareScenarios(a, b).find(row => row.key === 'emi')
  assert.equal(emi.a, null)
  assert.equal(emi.delta, null)
})

test('FIRE forecast is exact when returns equal inflation', () => {
  const flat = fireForecast({ currentPortfolio: 0, monthlySaving: 50000, monthlyExpenses: 50000, annualReturn: 0, annualInflation: 0 })
  assert.equal(flat.target, 15000000)
  assert.equal(flat.months, 300)
  assert.equal(flat.realReturn, 0)
  const slower = fireForecast({ currentPortfolio: 0, monthlySaving: 20000, monthlyExpenses: 40000, annualReturn: 0, annualInflation: 0 })
  assert.equal(slower.months, 600)
  const done = fireForecast({ currentPortfolio: 20000000, monthlySaving: 0, monthlyExpenses: 50000, annualReturn: 7, annualInflation: 6 })
  assert.equal(done.months, 0)
  const stuck = fireForecast({ currentPortfolio: 0, monthlySaving: 0, monthlyExpenses: 50000, annualReturn: 7, annualInflation: 6 })
  assert.equal(stuck.months, null)
})

test('saved scenarios survive a vault round trip and drop corrupt ones', () => {
  const planning = { ...base(), scenarios: [createScenario(base(), 'Saved', 'keep-me')] }
  const restored = readPlanningState(JSON.parse(JSON.stringify(planning)))
  assert.equal(restored.scenarios.length, 1)
  assert.equal(restored.scenarios[0].name, 'Saved')
  assert.equal(restored.scenarios[0].planning.tax.salary, 2000000)
  assert.deepEqual(restored.scenarios[0].planning.scenarios, [])
  const broken = readPlanningState({ ...planning, scenarios: [{ nope: true }, planning.scenarios[0]] })
  assert.equal(broken.scenarios.length, 1)
})
