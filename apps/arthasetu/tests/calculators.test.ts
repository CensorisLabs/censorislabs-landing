import assert from 'node:assert/strict'
import test from 'node:test'

import { CALCULATORS, CALCULATOR_GROUPS, type Calculator } from '../src/domain/calculators.ts'

const byId = (id: string): Calculator => {
  const calculator = CALCULATORS.find(item => item.id === id)
  assert.ok(calculator, `missing calculator ${id}`)
  return calculator
}

/** Runs a calculator with its defaults, overridden by the given values. */
function run(id: string, overrides: Record<string, string> = {}) {
  const calculator = byId(id)
  const values = calculator.fields.reduce<Record<string, string>>((acc, field) => {
    acc[field.key] = overrides[field.key] ?? field.value
    return acc
  }, {})
  return calculator.compute(values)
}

test('every calculator has fields, a group and produces an answer', () => {
  assert.ok(CALCULATORS.length >= 25)
  for (const calculator of CALCULATORS) {
    assert.ok(calculator.fields.length > 0, `${calculator.id} has no fields`)
    assert.ok(CALCULATOR_GROUPS.includes(calculator.group), `${calculator.id} group unknown`)
    const result = calculator.compute(calculator.fields.reduce<Record<string, string>>((acc, field) => { acc[field.key] = field.value; return acc }, {}))
    assert.equal(typeof result.headline, 'string')
    assert.ok(result.headline.length > 0, `${calculator.id} rendered an empty headline`)
    assert.ok(result.note.length > 0, `${calculator.id} rendered an empty note`)
  }
})

test('SIP compounds monthly and reports the gain', () => {
  const result = run('sip', { amount: '10000', rate: '12', years: '10' })
  // 10k/month at 12% for 10 years is about ₹23.2 L.
  assert.equal(result.headline, '₹23.23 L')
  assert.match(result.note, /93\.6% on ₹12\.00 L invested/)
})

test('EMI matches the standard amortisation formula', () => {
  const result = run('emi', { principal: '500000', rate: '9', years: '5' })
  // ₹5 L at 9% for 5 years is ₹10,379 a month.
  assert.equal(result.headline, '₹10,379')
})

test('a zero-interest EMI simply splits the principal', () => {
  const result = run('emi', { principal: '120000', rate: '0', years: '1' })
  assert.equal(result.headline, '₹10,000')
})

test('CAGR inverts a doubling over ten years to about 7.2%', () => {
  const result = run('cagr', { start: '100000', end: '200000', years: '10' })
  assert.equal(result.headline, '7.18%')
})

test('real return strips inflation instead of subtracting it', () => {
  const result = run('real-return', { nominal: '11', inflation: '6' })
  assert.equal(result.headline, '4.72%')
})

test('FD uses the chosen compounding frequency', () => {
  const annual = run('fd', { principal: '100000', rate: '10', years: '1', frequency: '1' })
  const quarterly = run('fd', { principal: '100000', rate: '10', years: '1', frequency: '4' })
  assert.equal(annual.rows?.[1][1], '10%')
  assert.equal(quarterly.rows?.[1][1], '10.38%')
  assert.match(quarterly.note, /₹10,381 interest/)
})

test('credit card interest grows without a large enough payment', () => {
  const slow = run('credit-card', { balance: '50000', apr: '42', payment: '100' })
  assert.equal(slow.tone, 'bad')
  const clearing = run('credit-card', { balance: '50000', apr: '42', payment: '10000' })
  assert.match(clearing.note, /months to clear/)
})

test('HRA exemption takes the smallest of the three rules', () => {
  const metro = run('hra', { basic: '60000', hra: '24000', rent: '25000', metro: 'yes' })
  // Smallest of ₹24,000, ₹19,000 (rent − 10% basic) and ₹30,000.
  assert.equal(metro.headline, '₹19,000')
})

test('new-regime tax applies the 87A rebate under ₹12 L', () => {
  const rebated = run('income-tax', { income: '1200000' })
  assert.equal(rebated.headline, '₹0')
  const taxable = run('income-tax', { income: '2000000' })
  assert.match(taxable.headline, /₹/)
  assert.notEqual(taxable.headline, '₹0')
})

test('split bill adds the tip before dividing', () => {
  const result = run('split-bill', { amount: '2400', people: '4', tip: '10' })
  assert.equal(result.headline, '₹660')
})

test('SWP either exhausts the corpus or never does', () => {
  const heavy = run('swp', { corpus: '1000000', withdrawal: '50000', rate: '8' })
  assert.match(heavy.headline, /y/)
  const light = run('swp', { corpus: '1000000', withdrawal: '1000', rate: '8' })
  assert.equal(light.headline, 'Never')
})

test('blank or garbled input never yields NaN', () => {
  for (const calculator of CALCULATORS) {
    const values = calculator.fields.reduce<Record<string, string>>((acc, field) => { acc[field.key] = ''; return acc }, {})
    const result = calculator.compute(values)
    assert.ok(!/NaN|Infinity|undefined/.test(`${result.headline} ${result.note}`), `${calculator.id} leaked an invalid value`)
  }
})
