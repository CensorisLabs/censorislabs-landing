import { addDays, getDay, todayKey } from './store.js'
import { calorieFloor, dayTotals, goalDelta, round, tdee } from './calc.js'

const KCAL_PER_KG = 7700

function dayDiff(from, to) {
  return Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000)
}

function regressionSlope(points) {
  if (points.length < 2) return null
  const xs = points.map(point => dayDiff(points[0].date, point.date))
  const ys = points.map(point => point.kg)
  const meanX = xs.reduce((sum, value) => sum + value, 0) / xs.length
  const meanY = ys.reduce((sum, value) => sum + value, 0) / ys.length
  const denominator = xs.reduce((sum, value) => sum + (value - meanX) ** 2, 0)
  if (denominator === 0) return null
  const numerator = xs.reduce((sum, value, index) => sum + (value - meanX) * (ys[index] - meanY), 0)
  return numerator / denominator
}

/**
 * Estimate maintenance calories from what actually happened:
 * average intake minus the energy represented by the weight trend.
 * `intakeByDate` is keyed by YYYY-MM-DD and only logged days count.
 */
export function computeAdaptiveTdee({
  weights = [],
  intakeByDate = {},
  endDate = todayKey(),
  days = 28,
  formulaTdee = null,
  goalAdjustment = 0,
  floor = null,
} = {}) {
  const windowDays = Math.max(14, Math.min(90, Math.round(Number(days) || 28)))
  const startDate = addDays(endDate, -(windowDays - 1))

  const byDate = new Map()
  for (const entry of weights) {
    const date = String(entry?.date || '')
    const kg = Number(entry?.kg)
    if (date < startDate || date > endDate || !Number.isFinite(kg) || kg <= 0) continue
    byDate.set(date, kg)
  }
  const points = [...byDate.entries()].map(([date, kg]) => ({ date, kg })).sort((a, b) => a.date.localeCompare(b.date))
  const intake = Object.entries(intakeByDate)
    .filter(([date, kcal]) => date >= startDate && date <= endDate && Number(kcal) > 0)
    .map(([date, kcal]) => ({ date, kcal: Number(kcal) }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const intakeDays = intake.length
  const spanDays = points.length >= 2 ? dayDiff(points[0].date, points.at(-1).date) : 0
  const coverage = windowDays ? round(intakeDays / windowDays, 2) : 0
  const base = {
    available: false,
    reason: '',
    windowDays,
    startDate,
    endDate,
    intakeDays,
    coverage,
    weighIns: points.length,
    spanDays,
    firstWeight: points[0]?.kg ?? null,
    lastWeight: points.at(-1)?.kg ?? null,
    weightChange: points.length >= 2 ? round(points.at(-1).kg - points[0].kg, 1) : null,
    weeklyChange: null,
    avgIntake: intakeDays ? Math.round(intake.reduce((sum, entry) => sum + entry.kcal, 0) / intakeDays) : null,
    formulaTdee: formulaTdee == null ? null : Math.round(Number(formulaTdee)),
    estimatedTdee: null,
    difference: null,
    confidence: 'low',
    plausible: false,
    suggestedTarget: null,
  }

  if (intakeDays < 7) return { ...base, reason: 'Log food on at least 7 days in this window.' }
  if (points.length < 3) return { ...base, reason: 'Add at least 3 weigh-ins in this window.' }
  if (spanDays < 10) return { ...base, reason: 'Weigh-ins need to span at least 10 days.' }

  const slope = regressionSlope(points)
  if (slope == null || !Number.isFinite(slope)) return { ...base, reason: 'The weight trend needs more variation.' }

  const avgIntake = Math.round(intake.reduce((sum, entry) => sum + entry.kcal, 0) / intakeDays)
  const estimatedTdee = Math.round(avgIntake - slope * KCAL_PER_KG)
  const confidence = intakeDays >= 21 && points.length >= 6 && spanDays >= 21 && coverage >= 0.75
    ? 'high'
    : intakeDays >= 10 && points.length >= 4 && spanDays >= 14 && coverage >= 0.5
      ? 'medium'
      : 'low'
  const formula = formulaTdee == null ? null : Math.round(Number(formulaTdee))
  const floorValue = floor == null ? null : Number(floor)
  const adjustment = Number(goalAdjustment) || 0
  const suggestedTarget = Math.round(Math.max(floorValue || 0, estimatedTdee + adjustment) / 10) * 10

  return {
    ...base,
    available: true,
    reason: '',
    intakeDays,
    coverage,
    weighIns: points.length,
    spanDays,
    avgIntake,
    estimatedTdee,
    formulaTdee: formula,
    difference: formula == null ? null : estimatedTdee - formula,
    weeklyChange: round(slope * 7, 2),
    confidence,
    plausible: estimatedTdee >= 1000 && estimatedTdee <= 6000,
    suggestedTarget,
  }
}

export function adaptiveTdeeFor(profile, endDate = todayKey(), days = 28) {
  const intakeByDate = {}
  for (let index = 0; index < days; index += 1) {
    const date = addDays(endDate, index - (days - 1))
    const day = getDay(date, false)
    intakeByDate[date] = dayTotals(profile, day).food.kcal
  }
  return computeAdaptiveTdee({
    weights: profile.weights || [],
    intakeByDate,
    endDate,
    days,
    formulaTdee: tdee(profile),
    goalAdjustment: goalDelta(profile),
    floor: calorieFloor(profile),
  })
}
