// Fast offline food search.
//
// The app has 359+ foods and the picker filters on every keystroke. Building the
// searchable string once per food object (cached in a WeakMap) avoids rebuilding
// name/category/tags/code for every food on every key press.
//
// Two extras keep search forgiving without a network or fuzzy library:
// everyday-name aliases ("roti" finds Whole-wheat roti) and a bounded edit
// distance fallback when the exact pass finds nothing ("chiken").

import { FOOD_ALIASES } from '../data/aliases.js'

const haystacks = new WeakMap()
const wordCache = new WeakMap()
const WORD_SPLIT = /[^a-z0-9]+/

export function foodHaystack(food) {
  if (!food) return ''
  let haystack = haystacks.get(food)
  if (haystack === undefined) {
    const aliases = FOOD_ALIASES[food.id] || []
    haystack = `${food.name || ''} ${food.cat || ''} ${(food.tags || []).join(' ')} ${food.code || ''} ${aliases.join(' ')}`.toLowerCase()
    haystacks.set(food, haystack)
  }
  return haystack
}

function foodWords(food) {
  let words = wordCache.get(food)
  if (words === undefined) {
    words = foodHaystack(food).split(WORD_SPLIT).filter(Boolean)
    wordCache.set(food, words)
  }
  return words
}

function editDistance(left, right, max) {
  if (left === right) return 0
  if (Math.abs(left.length - right.length) > max) return max + 1
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index)
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row]
    let smallest = row
    for (let column = 1; column <= right.length; column += 1) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1
      const value = Math.min(previous[column] + 1, current[column - 1] + 1, previous[column - 1] + cost)
      current[column] = value
      if (value < smallest) smallest = value
    }
    if (smallest > max) return max + 1
    previous = current
  }
  return previous[right.length]
}

/** Lower is better; Infinity means this token does not describe the food. */
function tokenScore(token, words) {
  let best = Infinity
  for (const word of words) {
    if (word === token) return 0
    if (word.startsWith(token)) best = Math.min(best, 1)
    else if (token.length >= 4 && token.startsWith(word)) best = Math.min(best, 2)
    else {
      const max = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0
      if (max && Math.abs(word.length - token.length) <= max && editDistance(token, word, max) <= max) {
        best = Math.min(best, 3)
      }
    }
  }
  return best
}

/**
 * Every word must appear in the food's name, category, tags, aliases or
 * barcode. A single token that exactly matches a barcode also matches.
 * When nothing matches exactly, near-miss words are accepted; results are
 * ordered so closer matches come first.
 */
export function searchFoods(foods = [], query = '') {
  const tokens = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!tokens.length) return foods
  const code = tokens.length === 1 ? tokens[0] : ''
  const exact = foods.filter(food => {
    if (code && String(food.code || '') === code) return true
    const haystack = foodHaystack(food)
    return tokens.every(token => haystack.includes(token))
  })
  if (exact.length) return exact

  const fuzzy = []
  for (const food of foods) {
    const words = foodWords(food)
    let total = 0
    let matched = true
    for (const token of tokens) {
      const score = tokenScore(token, words)
      if (score === Infinity) { matched = false; break }
      total += score
    }
    if (matched) fuzzy.push({ food, score: total })
  }
  return fuzzy
    .sort((left, right) => left.score - right.score || String(left.food.name).localeCompare(String(right.food.name)))
    .map(item => item.food)
}
