// Plate totals for logging several foods at once.
//
// Pure: the caller supplies a food lookup, so this can be tested without the
// store and reused by any screen that shows a mixed plate.

function round1(value) {
  return Math.round(value * 10) / 10
}

/**
 * Sum a plate of { foodId, grams } rows. Unknown foods and non-positive
 * amounts are skipped rather than counted as zero-calorie food.
 */
export function plateTotals(items = [], lookup = () => null) {
  const totals = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, grams: 0 }
  for (const item of items) {
    const food = lookup(item?.foodId)
    const grams = Number(item?.grams)
    if (!food || !Number.isFinite(grams) || grams <= 0) continue
    const factor = grams / 100
    totals.kcal += (Number(food.kcal) || 0) * factor
    totals.p += (Number(food.p) || 0) * factor
    totals.c += (Number(food.c) || 0) * factor
    totals.f += (Number(food.f) || 0) * factor
    totals.fib += (Number(food.fib) || 0) * factor
    totals.grams += grams
  }
  return {
    kcal: Math.round(totals.kcal),
    p: round1(totals.p),
    c: round1(totals.c),
    f: round1(totals.f),
    fib: round1(totals.fib),
    grams: Math.round(totals.grams),
  }
}

/** Calories for one plate row, rounded for display. */
export function plateItemKcal(food, grams) {
  const amount = Number(grams)
  if (!food || !Number.isFinite(amount) || amount <= 0) return 0
  return Math.round((Number(food.kcal) || 0) * amount / 100)
}
