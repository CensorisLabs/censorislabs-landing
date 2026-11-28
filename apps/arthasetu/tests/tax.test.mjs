import { test } from 'node:test'
import assert from 'node:assert/strict'
import { estimateTax } from '../src/domain/finance.ts'

// Golden numbers for the Tax Year 2026–27 engine. Each expectation was worked
// out by hand from the slab tables the engine uses, so a change to a rate, a
// cap or the rebate logic fails here instead of quietly changing someone's tax.

const base = {
  salary: 0,
  age: 30,
  resident: true,
  section80C: 0,
  healthSelf: 0,
  healthParents: 0,
  parentsSenior: false,
  section24: 0,
  basicSalary: 0,
  dearnessAllowance: 0,
  hraReceived: 0,
  annualRent: 0,
  metro: false,
}

const near = (actual, expected, label) =>
  assert.ok(Math.abs(actual - expected) < 0.5, `${label}: expected ${expected}, got ${actual}`)

test('new regime: taxable salary up to the rebate limit pays nothing', () => {
  const { new: result } = estimateTax({ ...base, salary: 12_75_000 })
  near(result.taxable, 12_00_000, 'taxable')
  near(result.tax, 60_000, 'slab tax')
  near(result.rebate, 60_000, 'rebate')
  near(result.total, 0, 'total')
})

test('new regime: just above the rebate limit pays only the excess, not the cliff', () => {
  const { new: result } = estimateTax({ ...base, salary: 13_00_000 })
  near(result.taxable, 12_25_000, 'taxable')
  near(result.tax, 63_750, 'slab tax')
  near(result.rebate, 38_750, 'marginal relief through the rebate')
  near(result.total, 26_000, 'tax plus cess')
})

test('new regime: mid slabs and cess', () => {
  const { new: result } = estimateTax({ ...base, salary: 20_00_000 })
  near(result.taxable, 19_25_000, 'taxable after the 75,000 standard deduction')
  near(result.tax, 1_85_000, 'slab tax')
  near(result.surcharge, 0, 'no surcharge')
  near(result.cess, 7_400, 'cess')
  near(result.total, 1_92_400, 'total')
})

test('old regime: slabs, standard deduction and cess', () => {
  const { old: result } = estimateTax({ ...base, salary: 20_00_000 })
  near(result.taxable, 19_50_000, 'taxable after the 50,000 standard deduction')
  near(result.tax, 3_97_500, 'slab tax')
  near(result.total, 4_13_400, 'total')
})

test('old regime: 87A rebate wipes out tax up to five lakh of taxable income', () => {
  const { old: result } = estimateTax({ ...base, salary: 5_50_000 })
  near(result.taxable, 5_00_000, 'taxable')
  near(result.tax, 12_500, 'slab tax')
  near(result.rebate, 12_500, 'rebate')
  near(result.total, 0, 'total')
})

test('80C is capped at 1.5 lakh and 24(b) at 2 lakh', () => {
  const { old: result } = estimateTax({ ...base, salary: 20_00_000, section80C: 3_00_000, section24: 3_50_000 })
  near(result.taxable, 20_00_000 - 50_000 - 1_50_000 - 2_00_000, 'taxable')
  near(result.tax, 2_92_500, 'slab tax')
  near(result.total, 3_04_200, 'total')
})

test('HRA exemption is the least of the three tests', () => {
  const rent = { basicSalary: 6_00_000, hraReceived: 2_40_000, annualRent: 3_00_000, metro: true }
  const { old: metro } = estimateTax({ ...base, salary: 20_00_000, ...rent })
  // min(2,40,000 received, 3,00,000 - 60,000 rent rule, 50% of basic 3,00,000) = 2,40,000
  near(metro.taxable, 20_00_000 - 50_000 - 2_40_000, 'metro taxable')
  near(metro.total, 3_38_520, 'metro total')
  const { old: nonMetro } = estimateTax({ ...base, salary: 20_00_000, ...rent, metro: false })
  // 40% of basic is 2,40,000, so the exemption is still 2,40,000
  near(nonMetro.total, 3_38_520, 'non-metro total')
})

test('senior citizens get the wider old-regime exemption', () => {
  const { old: senior } = estimateTax({ ...base, salary: 15_00_000, age: 65 })
  near(senior.taxable, 14_50_000, 'taxable')
  near(senior.tax, 2_45_000, 'slab tax')
  near(senior.total, 2_54_800, 'total')
  const { old: superSenior } = estimateTax({ ...base, salary: 15_00_000, age: 82 })
  near(superSenior.taxable, 14_50_000, 'taxable')
  // 0–5 lakh nil, then 20% to 10 lakh, then 30%
  near(superSenior.tax, 2_35_000, 'super-senior slab tax')
})

test('surcharge applies above 50 lakh and is capped by marginal relief', () => {
  const { new: result } = estimateTax({ ...base, salary: 60_00_000 })
  near(result.taxable, 59_25_000, 'taxable')
  near(result.tax, 13_57_500, 'slab tax')
  near(result.surcharge, 1_35_750, '10% surcharge')
  near(result.total, 15_52_980, 'total with surcharge and cess')
})

test('old regime surcharge steps at one crore and never exceeds marginal relief', () => {
  const { old: result } = estimateTax({ ...base, salary: 1_20_00_000 })
  near(result.tax, 33_97_500, 'slab tax')
  near(result.surcharge, 5_09_625, '15% surcharge')
  near(result.total, 40_63_410, 'total')
})

test('a non-resident gets no rebate', () => {
  const { new: result } = estimateTax({ ...base, salary: 12_75_000, resident: false })
  near(result.taxable, 12_00_000, 'taxable')
  near(result.rebate, 0, 'no rebate')
  near(result.total, 62_400, 'tax plus cess')
})

test('both regimes are returned for the same input so they can be compared', () => {
  const both = estimateTax({ ...base, salary: 20_00_000, section80C: 1_50_000 })
  assert.equal(both.old.regime, 'old')
  assert.equal(both.new.regime, 'new')
  assert.ok(both.old.total > both.new.total, 'at this income the new regime is cheaper')
})

test('nonsense input does not produce NaN or negative tax', () => {
  const both = estimateTax({ ...base, salary: Number.NaN, age: Number.NaN, section80C: Number.NaN })
  for (const result of [both.old, both.new]) {
    near(result.total, 0, 'total')
    assert.ok(Number.isFinite(result.total), 'finite total')
  }
})
