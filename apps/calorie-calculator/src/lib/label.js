// Nutrition-label reading and calorie calculations, done locally.
//
// A label is pasted as text: the parser finds the values, detects whether they
// are per 100 g/ml or per serving, converts to a per-100 base so the food
// database stays consistent, and fills in energy from the macros when the label
// has no calorie line.

const ROUND_KEYS = new Set(['p', 'c', 'f', 'fib', 'sug'])

export function kcalFromMacros(p = 0, c = 0, f = 0) {
  return Math.round(Math.max(0, Number(p) || 0) * 4 + Math.max(0, Number(c) || 0) * 4 + Math.max(0, Number(f) || 0) * 9)
}

function parseNumber(token) {
  const clean = String(token || '').replace(/\s/g, '')
  if (!clean) return NaN
  if (/^\d+,\d{1,3}$/.test(clean)) return Number(clean.replace(',', '.'))
  return Number(clean.replace(/,/g, ''))
}

function roundValues(values) {
  const out = {}
  for (const [key, value] of Object.entries(values)) {
    if (!Number.isFinite(value) || value < 0) continue
    out[key] = ROUND_KEYS.has(key) ? Math.round(value * 10) / 10 : Math.round(value)
  }
  return out
}

function gramsFrom(value, unit) {
  if (unit === 'mg') return value / 1000
  if (unit === 'mcg' || unit === 'µg' || unit === 'ug') return value / 1_000_000
  return value
}

function sodiumMg(value, unit) {
  if (unit === 'g') return value * 1000
  if (unit === 'mcg' || unit === 'µg' || unit === 'ug') return value / 1000
  return value
}

function firstValue(fragment, pattern) {
  const match = pattern.exec(fragment)
  if (!match) return null
  const rest = fragment.slice(match.index + match[0].length)
  const number = /(\d+(?:[.,]\d+)?)\s*(kcal|kj|mg|mcg|µg|ug|g|ml)?/i.exec(rest)
  if (!number) return null
  const value = parseNumber(number[1])
  if (!Number.isFinite(value)) return null
  return { value, unit: (number[2] || '').toLowerCase() }
}

/**
 * Read a pasted nutrition label.
 *
 * Returns the values as written, a per-100 g/ml version for the food database,
 * and a per-serving version when a serving size is known. Nothing is guessed
 * silently: `missing`, `warnings` and `kcalComputed` say what was inferred.
 */
export function parseNutritionLabel(text, { servingGrams = null } = {}) {
  const source = String(text || '')
  const fragments = source
    // A comma between values separates nutrients, but a comma inside a number
    // (12,5 g) is a decimal separator and must stay attached.
    .split(/[\n;]+|,(?!\d)/)
    .map(fragment => fragment.replace(/\s+/g, ' ').trim())
    .filter(Boolean)

  const raw = {}
  let energyKj = false

  const energyFragment = fragments.find(fragment => /\b(energy|calories?)\b/i.test(fragment))
  if (energyFragment) {
    const kcalMatch = /(\d+(?:[.,]\d+)?)\s*kcal/i.exec(energyFragment)
    const kjMatch = /(\d+(?:[.,]\d+)?)\s*kj/i.exec(energyFragment)
    if (kcalMatch) {
      raw.kcal = parseNumber(kcalMatch[1])
    } else if (kjMatch) {
      raw.kcal = parseNumber(kjMatch[1]) / 4.184
      energyKj = true
    } else {
      const plain = /(\d+(?:[.,]\d+)?)/.exec(energyFragment)
      if (plain) raw.kcal = parseNumber(plain[1])
    }
  }

  const macroPatterns = {
    p: [/\btotal protein\b/i, /\bprotein\b/i],
    c: [/\btotal carbohydrate(s)?\b/i, /\bcarbohydrate(s)?\b/i, /\bcarbs?\b/i],
    f: [/\btotal fat\b/i, /\bfat\b/i],
    fib: [/\bfib(?:re|er)\b/i],
    sug: [/\btotal sugars?\b/i, /\bsugars?\b/i],
  }

  for (const [key, patterns] of Object.entries(macroPatterns)) {
    for (const fragment of fragments) {
      if (key === 'f' && /saturat|trans|polyunsatur|monounsatur/i.test(fragment)) continue
      if (key === 'c' && /added sugar/i.test(fragment)) continue
      if (key === 'sug' && /added sugar/i.test(fragment)) continue
      let hit = null
      for (const pattern of patterns) {
        hit = firstValue(fragment, pattern)
        if (hit) break
      }
      if (hit) {
        raw[key] = gramsFrom(hit.value, hit.unit)
        break
      }
    }
  }

  const sodiumFragment = fragments.find(fragment => /\bsodium\b/i.test(fragment))
  if (sodiumFragment) {
    const hit = firstValue(sodiumFragment, /\bsodium\b/i)
    if (hit) raw.na = sodiumMg(hit.value, hit.unit)
  } else {
    const saltFragment = fragments.find(fragment => /\bsalt\b/i.test(fragment))
    if (saltFragment) {
      const hit = firstValue(saltFragment, /\bsalt\b/i)
      if (hit) raw.na = gramsFrom(hit.value, hit.unit) * 400
    }
  }

  const detectedServing = /\bserving\s*(?:size)?\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i.exec(source)
    || /\b(?:per\s*serving|serving)\s*[\(\-:]?\s*(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i.exec(source)
  const detectedServingGrams = detectedServing ? parseNumber(detectedServing[1]) : null

  const packMatch = /servings?\s*per\s*(?:pack|container|box|bottle|can|jar|pouch)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/i.exec(source)
    || /(\d+(?:[.,]\d+)?)\s*servings?\s*per\s*(?:pack|container|box|bottle|can|jar|pouch)/i.exec(source)
    || /(?:pack|container|box|bottle|can|jar|pouch)\s*(?:contains|has|of)?\s*(\d+(?:[.,]\d+)?)\s*servings?/i.exec(source)
    || /makes\s*(\d+(?:[.,]\d+)?)\s*servings?/i.exec(source)
  const servingsPerPack = packMatch ? parseNumber(packMatch[1]) : null

  const drainedMatch = /(?:net\s*)?drained\s*weight\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i.exec(source)
  const drainedWeightGrams = drainedMatch ? parseNumber(drainedMatch[1]) : null
  const grams = Number(servingGrams) > 0 ? Number(servingGrams) : detectedServingGrams

  const per100Marked = /\bper\s*100\s*(?:g|ml)\b/i.test(source) || /\/\s*100\s*(?:g|ml)\b/i.test(source)
  const perServingMarked = /\bper\s*(?:serving|serve|portion|pack|piece|slice)\b/i.test(source)
  const basis = per100Marked ? '100g' : perServingMarked ? 'serving' : 'unknown'

  const warnings = []
  const kcalComputed = !Number.isFinite(raw.kcal)
  if (kcalComputed && (raw.p || raw.c || raw.f)) {
    raw.kcal = kcalFromMacros(raw.p, raw.c, raw.f)
    warnings.push('No calorie line was found, so energy was calculated from the macros (4/4/9 per gram).')
  } else if (kcalComputed) {
    warnings.push('No calorie value was found. Add energy or macros to the label text.')
  }
  if (energyKj) warnings.push('Energy was written in kJ and converted to kcal (÷ 4.184).')
  if (basis === 'unknown') warnings.push('No “per 100 g/ml” or “per serving” line was found, so the values are treated as per 100 g/ml.')
  if (basis === 'serving' && !grams) warnings.push('The label is per serving but no serving size in grams was found. Enter it to convert to per 100 g/ml.')

  const per100 = basis === 'serving'
    ? (grams ? roundValues(Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, value * 100 / grams]))) : null)
    : roundValues(raw)
  const perServing = per100 && grams
    ? roundValues(Object.fromEntries(Object.entries(per100).map(([key, value]) => [key, value * grams / 100])))
    : basis === 'serving'
      ? roundValues(raw)
      : null
  const perPack = perServing && servingsPerPack
    ? roundValues(Object.fromEntries(Object.entries(perServing).map(([key, value]) => [key, value * servingsPerPack])))
    : null

  const missing = ['kcal', 'p', 'c', 'f', 'fib', 'sug', 'na'].filter(key => !Number.isFinite(raw[key]))

  return {
    raw: roundValues(raw),
    per100,
    perServing,
    basis,
    servingGrams: grams || null,
    perPack,
    servingsPerPack: Number.isFinite(servingsPerPack) && servingsPerPack > 0 ? servingsPerPack : null,
    drainedWeightGrams: Number.isFinite(drainedWeightGrams) && drainedWeightGrams > 0 ? drainedWeightGrams : null,
    missing,
    warnings,
    kcalComputed,
  }
}
