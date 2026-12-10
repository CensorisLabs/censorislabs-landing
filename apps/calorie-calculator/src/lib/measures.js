// Household measures for everyday portions.
//
// A kitchen scale is not always at hand, so these are category-level estimates
// of what one katori, cup, spoon, slice or handful weighs. They are starting
// points, not precision: the portion dialog still lets the grams be corrected.

// Category defaults in grams for one measure. The serving size on the food row
// always wins for "1 serving".
const CATEGORY_MEASURES = {
  Breakfast: [['katori', 150], ['bowl', 200], ['cup', 200], ['tbsp', 15], ['tsp', 5]],
  'Bread & bakery': [['slice', 30], ['piece', 45]],
  'Dairy & eggs': [['cup', 240], ['glass', 250], ['tbsp', 15], ['tsp', 5]],
  'Dals & legumes': [['katori', 150], ['bowl', 250], ['cup', 240], ['tbsp', 15]],
  'Indian mains': [['katori', 150], ['bowl', 250], ['cup', 240], ['piece', 100]],
  'Rice & grains': [['katori', 150], ['bowl', 250], ['cup', 180], ['tbsp', 15]],
  Protein: [['piece', 100], ['katori', 100], ['cup', 150]],
  Vegetables: [['katori', 100], ['bowl', 150], ['cup', 100], ['piece', 100]],
  Fruits: [['piece', 100], ['cup', 150], ['handful', 30]],
  'Nuts & seeds': [['handful', 30], ['tbsp', 15], ['cup', 120]],
  Sweets: [['piece', 40], ['tbsp', 20], ['cup', 150]],
  Drinks: [['glass', 250], ['cup', 200], ['tbsp', 15], ['tsp', 5]],
  'Fast food': [['piece', 150], ['slice', 100]],
  'Oils & sauces': [['tsp', 5], ['tbsp', 15], ['cup', 220]],
}

const MEASURE_NAMES = {
  katori: 'katori',
  bowl: 'bowl',
  cup: 'cup',
  glass: 'glass',
  tbsp: 'tbsp',
  tsp: 'tsp',
  handful: 'handful',
  slice: 'slice',
  piece: 'piece',
  serving: 'serving',
}

export function measureName(id) {
  return MEASURE_NAMES[id] || id
}

/**
 * Every measure that makes sense for this food, in a stable order, with the
 * gram (or millilitre) weight of one unit. "1 serving" always comes first and
 * uses the food's own reference serving.
 */
export function measuresFor(food) {
  if (!food) return []
  const isLiquid = food.tags?.includes('drink')
  const servingGrams = Math.max(1, Math.round(Number(food.serving?.g) || 100))
  const measures = []
  const seen = new Set()

  const push = (id, grams) => {
    const value = Math.max(1, Math.round(Number(grams) || 0))
    if (!value || seen.has(id)) return
    seen.add(id)
    measures.push({ id, name: measureName(id), grams: value, liquid: isLiquid })
  }

  push('serving', servingGrams)
  // A drink measures in liquid units even when its category is dairy or a
  // fruit. When the serving label already names a portion unit ("1 glass",
  // "1 katori"), that chip keeps the serving's own weight. Spoons stay at the
  // standard weight so a food's generous "1 tsp" cannot redefine a teaspoon.
  const servingLabel = String(food.serving?.label || '').toLowerCase()
  const prefersServing = new Set(['katori', 'bowl', 'cup', 'glass', 'slice', 'piece', 'handful'])
  const defaults = isLiquid ? CATEGORY_MEASURES.Drinks : (CATEGORY_MEASURES[food.cat] || [])
  for (const [id, grams] of defaults) {
    push(id, prefersServing.has(id) && servingLabel.includes(measureName(id)) ? servingGrams : grams)
  }
  return measures
}

export function gramsForMeasure(food, measureId) {
  const measure = measuresFor(food).find(item => item.id === measureId)
  return measure ? measure.grams : null
}

/** A short caption such as "1 katori ≈ 150 g". */
export function measureCaption(food, measureId) {
  const grams = gramsForMeasure(food, measureId)
  if (!grams) return ''
  const unit = food?.tags?.includes('drink') ? 'ml' : 'g'
  return `1 ${measureName(measureId)} ≈ ${grams} ${unit}`
}
