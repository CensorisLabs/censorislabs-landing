// Food database audits.
//
// Barcodes are used for offline lookup, so two foods sharing one code makes a
// scan ambiguous. These helpers find those conflicts and summarise coverage.

export function barcodeConflicts(foods = []) {
  const byCode = new Map()
  for (const food of foods) {
    const code = String(food?.code || '').trim()
    if (!code) continue
    if (!byCode.has(code)) byCode.set(code, [])
    byCode.get(code).push({ id: food.id, name: food.name, custom: Boolean(food.custom) })
  }
  return [...byCode.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([code, list]) => ({ code, foods: list }))
    .sort((left, right) => left.code.localeCompare(right.code))
}

export function conflictIdSet(conflicts = []) {
  const ids = new Set()
  for (const conflict of conflicts) {
    for (const food of conflict.foods) ids.add(food.id)
  }
  return ids
}

export function foodsByCode(code, foods = []) {
  const clean = String(code || '').trim()
  if (!clean) return []
  return foods.filter(food => String(food?.code || '').trim() === clean)
}

export function auditFoods(foods = []) {
  const withCode = foods.filter(food => String(food?.code || '').trim()).length
  return {
    total: foods.length,
    withCode,
    withoutCode: foods.length - withCode,
    conflicts: barcodeConflicts(foods),
    duplicatedFoods: conflictIdSet(barcodeConflicts(foods)).size,
  }
}
