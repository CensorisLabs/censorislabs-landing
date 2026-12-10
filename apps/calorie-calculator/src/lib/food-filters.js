// Small, opinionated nutrition filters for the food picker. They are thresholds
// per 100 g/ml, not targets, so they stay useful without a profile.

export const NUTRITION_FILTERS = [
  { id: 'high-protein', label: 'High protein', test: food => Number(food?.p) >= 20 },
  { id: 'low-calorie', label: 'Low calorie', test: food => Number(food?.kcal) <= 100 },
  { id: 'high-fibre', label: 'High fibre', test: food => Number(food?.fib) >= 5 },
  { id: 'low-sodium', label: 'Low sodium', test: food => Number(food?.na) <= 100 },
  { id: 'high-iron', label: 'High iron', test: food => Number(food?.micros?.fe) >= 3 },
]

export function matchesNutritionFilter(food, filter = 'all') {
  if (filter === 'all' || !filter) return true
  if (!food) return false
  const rule = NUTRITION_FILTERS.find(item => item.id === filter)
  if (!rule) return true
  try {
    return Boolean(rule.test(food))
  } catch {
    return false
  }
}
