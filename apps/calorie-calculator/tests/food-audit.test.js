import test from 'node:test'
import assert from 'node:assert/strict'

const { barcodeConflicts, conflictIdSet, auditFoods } = await import('../src/lib/food-audit.js')

const foods = [
  { id: 'a', name: 'Food A', code: '111', custom: true },
  { id: 'b', name: 'Food B', code: '222' },
  { id: 'c', name: 'Food C', code: '111' },
  { id: 'd', name: 'Food D', code: '  ' },
  { id: 'e', name: 'Food E' },
]

test('groups foods that share a barcode and sorts by code', () => {
  const conflicts = barcodeConflicts(foods)
  assert.equal(conflicts.length, 1)
  assert.equal(conflicts[0].code, '111')
  assert.deepEqual(conflicts[0].foods, [
    { id: 'a', name: 'Food A', custom: true },
    { id: 'c', name: 'Food C', custom: false },
  ])
})

test('blank and missing codes never conflict', () => {
  assert.deepEqual(barcodeConflicts([{ id: 'x', name: 'X', code: '' }, { id: 'y', name: 'Y', code: '   ' }]), [])
  assert.deepEqual(barcodeConflicts([]), [])
})

test('trims whitespace before comparing codes', () => {
  const conflicts = barcodeConflicts([{ id: 'a', name: 'A', code: ' 999 ' }, { id: 'b', name: 'B', code: '999' }])
  assert.equal(conflicts.length, 1)
  assert.equal(conflicts[0].code, '999')
})

test('conflictIdSet lists every food involved', () => {
  assert.deepEqual([...conflictIdSet(barcodeConflicts(foods))].sort(), ['a', 'c'])
  assert.equal(conflictIdSet([]).size, 0)
})

test('auditFoods counts coverage and duplicates', () => {
  const audit = auditFoods(foods)
  assert.equal(audit.total, 5)
  assert.equal(audit.withCode, 3)
  assert.equal(audit.withoutCode, 2)
  assert.equal(audit.conflicts.length, 1)
  assert.equal(audit.duplicatedFoods, 2)
})

test('an empty database audits cleanly', () => {
  assert.deepEqual(auditFoods([]), { total: 0, withCode: 0, withoutCode: 0, conflicts: [], duplicatedFoods: 0 })
})
