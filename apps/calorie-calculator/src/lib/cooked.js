// Conversions between raw and cooked weights.
//
// Nutrition rows are per 100 g of the row as named (usually cooked), so the
// diary needs the cooked weight. Someone who weighed 60 g of dry rice can use
// cookedFromRaw to get the ~180 g to log.

import { COOKED_YIELDS } from '../data/yields.js'

export function yieldFor(foodId) {
  return COOKED_YIELDS[foodId] || null
}

export function cookedFromRaw(foodId, rawGrams) {
  const info = yieldFor(foodId)
  const raw = Number(rawGrams)
  if (!info || !Number.isFinite(raw) || raw <= 0) return 0
  return Math.round(raw * info.factor)
}

export function rawFromCooked(foodId, cookedGrams) {
  const info = yieldFor(foodId)
  const cooked = Number(cookedGrams)
  if (!info || !Number.isFinite(cooked) || cooked <= 0) return 0
  return Math.round(cooked / info.factor)
}
