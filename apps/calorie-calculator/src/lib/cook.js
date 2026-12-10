// Recipe library and cook-mode helpers.
//
// Everything here is pure: names and nutrition stay with the store so these
// functions can be tested with plain recipe objects and reused by any screen.

export function stepList(recipe) {
  return (recipe?.steps || []).map(step => String(step || '').trim()).filter(Boolean)
}

/**
 * Scale a recipe's ingredient grams to the servings being cooked. The minimum
 * of one gram keeps a tiny fraction from turning an ingredient into nothing.
 */
export function scaleRecipe(recipe, servings = null) {
  const base = Math.max(1, Number(recipe?.servings) || 1)
  const wanted = Math.max(0.5, Number(servings) || base)
  const factor = wanted / base
  const items = (recipe?.items || [])
    .map(item => ({
      foodId: item.foodId,
      g: Math.max(1, Math.round((Number(item.g) || 0) * factor)),
    }))
    .filter(item => item.foodId)
  return {
    factor,
    servings: wanted,
    items,
    grams: items.reduce((sum, item) => sum + item.g, 0),
  }
}

export function recipeTagList(recipes = []) {
  const tags = new Set()
  for (const recipe of recipes) {
    for (const tag of recipe.tags || []) {
      const clean = String(tag || '').trim()
      if (clean) tags.add(clean)
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b))
}

/**
 * Filter recipes by free text, style tag and cooking time. Every search word
 * must appear somewhere, so "paneer quick" finds a quick paneer dish but not
 * every paneer recipe.
 */
export function filterRecipes(recipes = [], { query = '', tag = 'all', maxMinutes = 0, nameFor = null } = {}) {
  const words = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const limit = Number(maxMinutes) || 0
  return recipes.filter(recipe => {
    if (tag && tag !== 'all' && !(recipe.tags || []).includes(tag)) return false
    if (limit > 0 && (Number(recipe.minutes) || 0) > limit) return false
    if (!words.length) return true
    const ingredientNames = typeof nameFor === 'function'
      ? (recipe.items || []).map(item => nameFor(item.foodId) || '')
      : []
    const haystack = [
      recipe.name,
      ...(recipe.tags || []),
      ...(recipe.steps || []),
      ...ingredientNames,
    ].join(' ').toLowerCase()
    return words.every(word => haystack.includes(word))
  })
}

/**
 * A plain-text recipe sheet for the servings being cooked, ready to copy into
 * a note or send to someone.
 */
export function cookSheet(recipe, servings = null, nameFor = () => '') {
  const scaled = scaleRecipe(recipe, servings)
  const lines = [
    String(recipe?.name || 'Recipe'),
    `${scaled.servings} serving${scaled.servings === 1 ? '' : 's'} · ${Math.max(1, Number(recipe?.minutes) || 0)} min`,
    '',
    'Ingredients',
  ]
  for (const item of scaled.items) {
    lines.push(`- ${nameFor(item.foodId) || 'Ingredient'} — ${item.g} g`)
  }
  lines.push('', 'Method')
  const steps = stepList(recipe)
  if (steps.length) steps.forEach((step, index) => lines.push(`${index + 1}. ${step}`))
  else lines.push('No method saved for this recipe.')
  return lines.join('\n')
}
