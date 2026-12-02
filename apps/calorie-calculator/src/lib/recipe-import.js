// Turn a pasted recipe into ingredients. Ingredient lines are read for a
// quantity and a unit, the food name is matched against the offline database,
// and grams are estimated. Nothing is written and nothing leaves the device;
// unmatched lines are reported so the person can choose a food themselves.
import { FOODS } from '../data/foods.js'

const WORD_NUMBERS = {
  half: 0.5,
  quarter: 0.25,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
}

const FRACTIONS = { '½': '0.5', '¼': '0.25', '¾': '0.75', '⅓': '0.33', '⅔': '0.67', '⅛': '0.125' }

// Fixed-weight units.
const UNITS = {
  g: 1, gm: 1, gms: 1, gram: 1, grams: 1,
  kg: 1000, kgs: 1000, kilo: 1000, kilos: 1000,
  mg: 0.001,
  ml: 1, mls: 1, millilitre: 1, millilitres: 1, milliliter: 1, milliliters: 1,
  l: 1000, lt: 1000, litre: 1000, litres: 1000, liter: 1000, liters: 1000,
  tbsp: 15, tbsps: 15, tablespoon: 15, tablespoons: 15,
  tsp: 5, tsps: 5, teaspoon: 5, teaspoons: 5,
  cup: 200, cups: 200, katori: 150, katoris: 150,
  bowl: 200, bowls: 200, glass: 250, glasses: 250, mug: 250, mugs: 250,
  scoop: 30, scoops: 30, handful: 30, handfuls: 30, pinch: 1, pinches: 1,
  packet: 100, packets: 100, can: 330, cans: 330, tin: 100, tins: 100,
}

// Units that mean "one of the food", so grams come from the food's serving.
const SERVING_UNITS = new Set([
  'piece', 'pieces', 'pc', 'pcs', 'slice', 'slices', 'fillet', 'fillets',
  'egg', 'eggs', 'clove', 'cloves', 'sprig', 'sprigs', 'sheet', 'sheets',
  'strip', 'strips', 'ball', 'balls', 'stick', 'sticks', 'square', 'squares',
])

// Everyday Indian kitchen words that the database names differently.
const ALIASES = {
  dahi: 'curd',
  dohi: 'curd',
  yogurt: 'curd',
  yoghurt: 'curd',
  aloo: 'potato',
  pyaz: 'onion',
  pyaaz: 'onion',
  tamatar: 'tomato',
  doodh: 'milk',
  murgh: 'chicken',
  anda: 'egg',
  ande: 'egg',
  atta: 'roti',
  chapati: 'roti',
  chapatti: 'roti',
  phulka: 'roti',
  daal: 'dal',
  dhal: 'dal',
  chawal: 'rice',
  makhan: 'butter',
  paneer: 'paneer',
  soya: 'soya',
}

// Where a word could mean several dishes, prefer the plain ingredient.
const PREFERRED = {
  rice: 'rice-white',
  milk: 'milk-toned',
  curd: 'curd',
  chicken: 'chicken-breast',
  egg: 'egg-boiled',
  eggs: 'egg-boiled',
  dal: 'dal-tadka',
  bread: 'bread-white',
  oil: 'olive-oil',
  ghee: 'ghee',
  butter: 'butter',
  paneer: 'paneer',
  potato: 'potato',
  tomato: 'tomato',
  onion: 'onion',
  oats: 'oats',
  honey: 'honey',
}

const STOPWORDS = new Set(['and', 'with', 'of', 'the', 'a', 'an', 'to', 'for', 'in', 'on', 'or', 'plus', 'optional', 'fresh'])

const PREP_WORDS = new Set([
  'chopped', 'finely', 'roughly', 'diced', 'cubed', 'sliced', 'grated', 'minced',
  'crushed', 'peeled', 'boiled', 'beaten', 'melted', 'softened', 'divided',
  'toasted', 'ground', 'large', 'medium', 'small', 'ripe', 'extra', 'heaped',
  'level', 'packed', 'washed', 'cleaned', 'trimmed', 'boneless', 'skinless',
  'piece', 'pieces', 'cube', 'cubes', 'slice', 'fillet', 'fillets', 'cut',
  'thinly', 'thickly', 'lengthwise', 'finely',
])

const singular = word => {
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`
  if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2)
  if (word.endsWith('ss')) return word
  if (word.endsWith('s') && word.length > 3) return word.slice(0, -1)
  return word
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map(word => word.replace(/^-+|-+$/g, ''))
    .filter(word => word.length > 1 && !STOPWORDS.has(word))
    .map(word => ALIASES[word] || word)
    .map(singular)
}

const foodTokens = (() => {
  const cache = new Map()
  return food => {
    if (!cache.has(food.id)) cache.set(food.id, new Set([...tokenize(food.name), ...tokenize(food.id)]))
    return cache.get(food.id)
  }
})()

/**
 * Pick the food a written ingredient name refers to, or null.
 * Scoring favours lines whose words all appear in the food's name or id, then
 * the shorter, plainer name, so "paneer" resolves to Paneer and not a curry.
 */
export function suggestFood(name, foods = FOODS) {
  const clean = String(name || '').trim().toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()
  if (!clean) return null
  const direct = PREFERRED[clean]
  if (direct) {
    const preferred = foods.find(food => food.id === direct)
    if (preferred) return preferred
  }
  const query = tokenize(name).filter(word => !PREP_WORDS.has(word))
  if (!query.length) return null

  let best = null
  for (const food of foods) {
    const tokens = foodTokens(food)
    let exact = 0
    let partial = 0
    for (const word of query) {
      if (tokens.has(word)) exact += 1
      else if (word.length > 3 && [...tokens].some(token => token.length > 2 && (token.startsWith(word) || word.startsWith(token)))) partial += 1
    }
    // Every written word must appear in the food, so "magic masala" is not
    // silently logged as a masala dish.
    if (exact !== query.length) continue
    const score = exact * 3 + partial + (query.length > 1 && exact === query.length ? 2 : 0)
    const candidate = { food, score, exact, words: tokens.size }
    if (!best || candidate.score > best.score
      || (candidate.score === best.score && candidate.wordCount < best.wordCount)
      || (candidate.score === best.score && candidate.wordCount === best.wordCount && candidate.food.name.localeCompare(best.food.name) < 0)) {
      best = { ...candidate, wordCount: tokens.size }
    }
  }
  return best ? best.food : null
}

function numericWord(word) {
  return Object.prototype.hasOwnProperty.call(WORD_NUMBERS, word) ? WORD_NUMBERS[word] : null
}

/**
 * Read one ingredient line.
 * Returns null for headings, notes and lines with nothing to weigh.
 */
export function parseIngredientLine(raw, foods = FOODS) {
  let text = String(raw || '').trim()
  if (!text) return null
  text = text.replace(/^[-–—•*·]+\s*/, '').replace(/^\d+[.)]\s+/, '')
  for (const [glyph, value] of Object.entries(FRACTIONS)) text = text.split(glyph).join(value)
  text = text.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim()
  if (!/[a-z]/i.test(text)) return null
  if (/:\s*$/.test(text) && !/\d/.test(text)) return null

  const words = text.split(' ')
  const leading = numericWord(words[0]?.toLowerCase().replace(/[.,]$/, ''))
  if (leading != null) {
    words[0] = String(leading)
    text = words.join(' ')
  }

  const match = text.match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(.*)$/)
  let quantity = null
  let rest = text
  if (match) {
    const first = parseFloat(match[1])
    const divisor = match[2] ? parseFloat(match[2]) : null
    const second = match[3] ? parseFloat(match[3]) : null
    let value = divisor ? first / divisor : first
    if (second != null) value = (value + second) / 2
    if (Number.isFinite(value) && value > 0) quantity = value
    rest = match[4] || ''
  }

  let unit = null
  let unitGrams = null
  const unitMatch = rest.match(/^([a-zA-Z]+)\.?\s+(.+)$/)
  if (unitMatch) {
    const word = unitMatch[1].toLowerCase()
    if (Object.prototype.hasOwnProperty.call(UNITS, word)) {
      unit = word
      unitGrams = UNITS[word]
      rest = unitMatch[2]
    } else if (SERVING_UNITS.has(word)) {
      unit = word
      servingUnit = true
      rest = unitMatch[2]
    }
  } else if (rest.split(' ').length === 1 && Object.prototype.hasOwnProperty.call(UNITS, rest.toLowerCase())) {
    unit = rest.toLowerCase()
    unitGrams = UNITS[unit]
    rest = ''
  }

  let name = rest.split(',')[0].replace(/\s+/g, ' ').trim()
  name = name.split(' ').filter(word => !PREP_WORDS.has(word.toLowerCase())).join(' ').trim()
  if (!name) return null

  // A single word in the serving-unit position (e.g. "2 eggs") is the food.
  const food = suggestFood(name, foods)
  let grams = null
  if (food) {
    const serving = Number(food.serving?.g) || 100
    if (unitGrams != null) grams = quantity != null ? quantity * unitGrams : unitGrams
    else grams = (quantity != null ? quantity : 1) * serving
  } else if (unitGrams != null && quantity != null) {
    grams = quantity * unitGrams
  }
  const rounded = grams != null ? Math.max(1, Math.round(grams)) : null
  // A note with no amount and no match ("Salt to taste") is not an ingredient.
  if (!food && quantity == null && unitGrams == null) return null

  return {
    raw: String(raw).trim(),
    name,
    quantity,
    unit,
    grams: rounded,
    foodId: food ? food.id : null,
    foodName: food ? food.name : null,
    unitName: food ? food.serving?.label || '' : '',
    matched: Boolean(food),
  }
}

const cleanName = line => String(line || '')
  .replace(/^[-–—•*·]+\s*/, '')
  .replace(/:\s*$/, '')
  .replace(/\s+(recipe|receipe)$/i, '')
  .trim()

/**
 * Parse a whole pasted recipe. The first short, ingredient-free line becomes
 * the recipe name; "serves 4" and "20 minutes" are read when present.
 */
export function parseRecipeText(text, { foods = FOODS } = {}) {
  const source = String(text || '').replace(/\r\n?/g, '\n')
  const rawLines = source.split('\n')
  const lines = []
  let name = ''
  let nameTaken = false
  let servings = 0
  let minutes = 0

  for (const raw of rawLines) {
    const trimmed = raw.trim()
    if (!trimmed) continue

    const serveMatch = trimmed.match(/serves?\s*(\d+)|(\d+)\s*servings?/i)
    if (serveMatch) {
      servings = Number(serveMatch[1] || serveMatch[2]) || servings
      continue
    }
    const minuteMatch = trimmed.match(/(\d+)\s*(?:min|mins|minutes)\b/i)
    if (minuteMatch) {
      minutes = Number(minuteMatch[1]) || minutes
      continue
    }
    if (/^for\s/i.test(trimmed) || (!/\d/.test(trimmed) && /:\s*$/.test(trimmed))) continue
    if (!nameTaken && !lines.length && !/\d/.test(trimmed) && cleanName(trimmed).split(/\s+/).length <= 6) {
      name = cleanName(trimmed)
      nameTaken = true
      continue
    }
    const parsed = parseIngredientLine(trimmed, foods)
    if (parsed) lines.push(parsed)
  }

  const items = []
  for (const line of lines) {
    if (!line.foodId || !line.grams) continue
    const existing = items.find(item => item.foodId === line.foodId)
    if (existing) existing.g += line.grams
    else items.push({ foodId: line.foodId, g: line.grams })
  }

  const matchedCount = lines.filter(line => line.matched).length
  const unmatched = lines.filter(line => !line.matched).map(line => line.raw)
  return {
    name: name ? name.charAt(0).toUpperCase() + name.slice(1) : '',
    servings: servings || 1,
    minutes: minutes || 0,
    lines,
    items,
    matchedCount,
    unmatched,
    totalLines: lines.length,
  }
}
