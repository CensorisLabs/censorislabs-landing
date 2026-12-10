// Shared reading and summary helpers for the health tracker (vitals, medicines
// and symptoms). Everything works on local entries only; nothing is synced.
import { addDays, getDay, prettyDate, todayKey } from './store.js'
import { movementForDay } from './movement.js'
import { APP_NAME } from '../shared/brand.js'

export const VITAL_FIELDS = ['systolic', 'diastolic', 'pulse', 'glucose', 'spo2', 'tempC', 'respRate']

export const GLUCOSE_CONTEXTS = [
  { id: 'fasting', label: 'Fasting' },
  { id: 'post', label: 'After a meal' },
  { id: 'random', label: 'Any time' },
]

export const COMMON_SYMPTOMS = ['Headache', 'Fatigue', 'Nausea', 'Cramps', 'Dizziness', 'Bloating', 'Back pain', 'Poor sleep', 'Anxiety', 'Sore throat']

function calendarDiff(from, to) {
  return Math.round((new Date(`${to}T12:00:00`) - new Date(`${from}T12:00:00`)) / 86400000)
}

export function vitalsInRange(vitals = [], days = 7, end = todayKey()) {
  const start = addDays(end, -(Math.max(1, days) - 1))
  return vitals.filter(item => item && item.date >= start && item.date <= end)
}

export function latestVital(vitals = [], field) {
  const matches = vitals
    .filter(item => item && Number(item[field]) > 0)
    .sort((a, b) => b.date.localeCompare(a.date) || (Number(b.at) || 0) - (Number(a.at) || 0))
  return matches[0] || null
}

/** One averaged point per day, oldest first, for charting a single vital. */
export function vitalSeries(vitals = [], field, days = 14, end = todayKey()) {
  const start = addDays(end, -(Math.max(1, days) - 1))
  const buckets = new Map()
  for (const item of vitals) {
    if (!item || item.date < start || item.date > end) continue
    const value = Number(item[field])
    if (!Number.isFinite(value) || value <= 0) continue
    const bucket = buckets.get(item.date) || { date: item.date, total: 0, count: 0 }
    bucket.total += value
    bucket.count += 1
    buckets.set(item.date, bucket)
  }
  return [...buckets.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(bucket => ({ date: bucket.date, value: Math.round(bucket.total / bucket.count) }))
}

export function vitalAverage(vitals = [], field, days = 7, end = todayKey()) {
  const values = vitalSeries(vitals, field, days, end).map(point => point.value)
  if (!values.length) return null
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

export function bloodPressureCategory(systolic, diastolic) {
  const high = Number(systolic)
  const low = Number(diastolic)
  if (!high || !low) return { label: 'Not measured', tone: '' }
  if (high >= 180 || low >= 120) return { label: 'Very high · seek care', tone: 'bad' }
  if (high >= 140 || low >= 90) return { label: 'High', tone: 'bad' }
  if (high >= 130 || low >= 80) return { label: 'Elevated', tone: 'amber' }
  if (high < 90 || low < 60) return { label: 'Low', tone: 'amber' }
  return { label: 'In range', tone: 'good' }
}

export function pulseCategory(pulse) {
  const value = Number(pulse)
  if (!value) return { label: 'Not measured', tone: '' }
  if (value > 100) return { label: 'Above resting range', tone: 'amber' }
  if (value < 60) return { label: 'Below resting range', tone: 'amber' }
  return { label: 'Resting range', tone: 'good' }
}

export function glucoseCategory(value, context = 'random') {
  const level = Number(value)
  if (!level) return { label: 'Not measured', tone: '' }
  if (context === 'fasting') {
    if (level < 70) return { label: 'Low', tone: 'bad' }
    if (level < 100) return { label: 'In range', tone: 'good' }
    if (level < 126) return { label: 'Above range', tone: 'amber' }
    return { label: 'High', tone: 'bad' }
  }
  if (level < 140) return { label: 'In range', tone: 'good' }
  if (level < 200) return { label: 'Above range', tone: 'amber' }
  return { label: 'High', tone: 'bad' }
}

export function spo2Category(value) {
  const level = Number(value)
  if (!level) return { label: 'Not measured', tone: '' }
  if (level >= 95) return { label: 'In range', tone: 'good' }
  if (level >= 90) return { label: 'Low', tone: 'amber' }
  return { label: 'Very low · seek care', tone: 'bad' }
}

export function temperatureCategory(value) {
  const level = Number(value)
  if (!level) return { label: 'Not measured', tone: '' }
  if (level >= 38) return { label: 'Fever', tone: 'bad' }
  if (level >= 37.3) return { label: 'Elevated', tone: 'amber' }
  if (level < 35.5) return { label: 'Low', tone: 'amber' }
  return { label: 'In range', tone: 'good' }
}

export function medicationTakenToday(medId, logs = [], date = todayKey()) {
  return logs.some(entry => entry && entry.medId === medId && entry.date === date)
}

export function medicationAdherence(medications = [], logs = [], days = 7, end = todayKey()) {
  const active = medications.filter(med => med && med.active !== false)
  const start = addDays(end, -(Math.max(1, days) - 1))
  const expected = active.length * days
  const ids = new Set(active.map(med => med.id))
  const taken = logs.filter(entry => entry && entry.date >= start && entry.date <= end && ids.has(entry.medId)).length
  return { expected, taken, pct: expected ? Math.round(taken / expected * 100) : 0, active: active.length }
}

export function symptomSummary(symptoms = [], days = 14, end = todayKey()) {
  const start = addDays(end, -(Math.max(1, days) - 1))
  const recent = symptoms.filter(item => item && item.date >= start && item.date <= end)
  // Match the rest of the health tools: `Headache` and `headache` are one
  // symptom, displayed with the spelling used most often.
  const counts = new Map()
  for (const item of recent) {
    const name = String(item.name || '').trim()
    if (!name) continue
    const bucket = counts.get(name.toLowerCase()) || { count: 0, labels: new Map() }
    bucket.count += 1
    bucket.labels.set(name, (bucket.labels.get(name) || 0) + 1)
    counts.set(name.toLowerCase(), bucket)
  }
  const top = [...counts.values()]
    .map(bucket => ({ name: [...bucket.labels.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0], count: bucket.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5)
  return { total: recent.length, days, top, recent }
}

/**
 * Compare symptom days with food days in a window. This is a descriptive
 * pattern finder, not a diagnostic test: it only reports associations with
 * enough support and labels them as patterns rather than causes.
 */
export function symptomFoodPatterns({
  symptoms = [],
  foodsByDate = {},
  end = todayKey(),
  days = 30,
  minSymptomDays = 2,
  minFoodDays = 4,
  minLift = 0.25,
} = {}) {
  const start = addDays(end, -(Math.max(7, days) - 1))
  const loggedDates = Object.keys(foodsByDate)
    .filter(date => date >= start && date <= end && (foodsByDate[date] || []).length > 0)
    .sort()
  const logged = new Set(loggedDates)

  const symptomMap = new Map()
  for (const item of symptoms) {
    const date = String(item?.date || '')
    const name = String(item?.name || '').trim()
    if (!name || date < start || date > end) continue
    const key = name.toLowerCase()
    const entry = symptomMap.get(key) || { name, dates: new Set() }
    entry.dates.add(date)
    symptomMap.set(key, entry)
  }

  const foodMap = new Map()
  for (const date of loggedDates) {
    for (const item of foodsByDate[date] || []) {
      const label = String(item?.name || item?.foodId || '').trim()
      if (!label) continue
      const key = item?.foodId ? `id:${item.foodId}` : `name:${label.toLowerCase()}`
      const entry = foodMap.get(key) || { label, foodId: item?.foodId || null, dates: new Set() }
      entry.dates.add(date)
      foodMap.set(key, entry)
    }
  }

  const patterns = []
  for (const symptom of symptomMap.values()) {
    const comparedSymptomDates = [...symptom.dates].filter(date => logged.has(date))
    if (symptom.dates.size < minSymptomDays || comparedSymptomDates.length < minSymptomDays) continue
    const suspects = []
    for (const food of foodMap.values()) {
      const withDays = food.dates.size
      const withoutDays = loggedDates.length - withDays
      if (withDays < minFoodDays || withoutDays < 1) continue
      const withSymptomDays = comparedSymptomDates.filter(date => food.dates.has(date)).length
      if (withSymptomDays < 2) continue
      const withoutSymptomDays = comparedSymptomDates.length - withSymptomDays
      const rateWith = withSymptomDays / withDays
      const rateWithout = withoutSymptomDays / withoutDays
      const lift = rateWith - rateWithout
      if (lift < minLift) continue
      suspects.push({
        label: food.label,
        foodId: food.foodId,
        withDays,
        withSymptomDays,
        withoutDays,
        withoutSymptomDays,
        rateWith: Math.round(rateWith * 100),
        rateWithout: Math.round(rateWithout * 100),
        lift: Math.round(lift * 100),
      })
    }
    if (!suspects.length) continue
    suspects.sort((a, b) => b.lift - a.lift || b.withSymptomDays - a.withSymptomDays || a.label.localeCompare(b.label))
    patterns.push({
      name: symptom.name,
      days: symptom.dates.size,
      loggedSymptomDays: comparedSymptomDates.length,
      suspects: suspects.slice(0, 3),
    })
  }

  patterns.sort((a, b) => b.days - a.days || a.name.localeCompare(b.name))
  return {
    windowDays: days,
    loggedDays: loggedDates.length,
    symptomDays: symptomMap.size ? new Set([...symptomMap.values()].flatMap(item => [...item.dates])).size : 0,
    patterns: patterns.slice(0, 6),
  }
}

export function trialSummary(trial, symptoms = [], foodsByDate = {}, end = todayKey()) {
  if (!trial) return null
  const startDate = trial.startDate
  const plannedEnd = addDays(startDate, Math.max(1, Number(trial.days) || 14) - 1)
  const rawEnd = trial.status === 'completed' && trial.endedAt ? trial.endedAt : end
  const reviewEnd = rawEnd < startDate ? startDate : rawEnd > plannedEnd ? plannedEnd : rawEnd
  const elapsedDays = Math.max(0, Math.min(Number(trial.days) || 14, calendarDiff(startDate, reviewEnd) + 1))
  const symptomKey = String(trial.symptom || '').trim().toLowerCase()
  const foodName = String(trial.foodName || '').trim().toLowerCase()
  const isSuspect = entry => trial.foodId
    ? entry?.foodId === trial.foodId
    : String(entry?.name || '').trim().toLowerCase() === foodName

  const trialFoodDates = Object.keys(foodsByDate)
    .filter(date => date >= startDate && date <= reviewEnd && (foodsByDate[date] || []).length)
    .sort()
  const logged = new Set(trialFoodDates)
  const exposed = new Set(trialFoodDates.filter(date => (foodsByDate[date] || []).some(isSuspect)))
  const symptomDates = new Set(symptoms
    .filter(item => item && item.date >= startDate && item.date <= reviewEnd && String(item.name || '').trim().toLowerCase() === symptomKey)
    .map(item => item.date))

  const baselineDays = Math.max(1, Number(trial.baselineDays) || 14)
  const baselineStart = addDays(startDate, -baselineDays)
  const baselineSymptomDates = new Set(symptoms
    .filter(item => item && item.date >= baselineStart && item.date < startDate && String(item.name || '').trim().toLowerCase() === symptomKey)
    .map(item => item.date))
  const baselineRate = Math.round(baselineSymptomDates.size / baselineDays * 100)
  const trialRate = elapsedDays ? Math.round(symptomDates.size / elapsedDays * 100) : 0
  const status = trial.status === 'completed' ? 'completed' : end > plannedEnd ? 'review' : 'active'

  return {
    id: trial.id,
    symptom: trial.symptom,
    foodName: trial.foodName,
    days: Number(trial.days) || 14,
    startDate,
    endDate: plannedEnd,
    status,
    elapsedDays,
    remainingDays: Math.max(0, (Number(trial.days) || 14) - elapsedDays),
    progressPct: Math.min(100, Math.round(elapsedDays / (Number(trial.days) || 14) * 100)),
    symptomDays: symptomDates.size,
    symptomFreeDays: Math.max(0, elapsedDays - symptomDates.size),
    exposedDays: exposed.size,
    loggedDays: logged.size,
    adherencePct: logged.size ? Math.round((logged.size - exposed.size) / logged.size * 100) : null,
    baselineSymptomDays: baselineSymptomDates.size,
    baselineDays,
    baselineRate,
    trialRate,
    change: trialRate - baselineRate,
  }
}

/**
 * One readable health picture for the last N days: latest in-window vitals,
 * medicine ticks, symptom counts and every trial's baseline-versus-trial rates.
 * Pure input/output so it can be tested and shared without touching the DOM.
 */
export function healthReportModel({
  profile = null,
  vitals = [],
  medications = [],
  medicationLogs = [],
  symptoms = [],
  trials = [],
  foodsByDate = {},
  end = todayKey(),
  days = 30,
} = {}) {
  const span = Math.max(1, Number(days) || 30)
  const start = addDays(end, -(span - 1))
  const readings = vitals.filter(item => item && item.date >= start && item.date <= end)
  const newest = list => [...list]
    .sort((a, b) => b.date.localeCompare(a.date) || (Number(b.at) || 0) - (Number(a.at) || 0))[0] || null

  const rows = []
  const bp = newest(readings.filter(item => Number(item.systolic) > 0 && Number(item.diastolic) > 0))
  if (bp) rows.push({ label: 'Blood pressure', value: `${bp.systolic}/${bp.diastolic}`, unit: 'mmHg', category: bloodPressureCategory(bp.systolic, bp.diastolic) })
  const pulse = newest(readings.filter(item => Number(item.pulse) > 0))
  if (pulse) rows.push({ label: 'Resting pulse', value: String(pulse.pulse), unit: 'bpm', category: pulseCategory(pulse.pulse) })
  const glucose = newest(readings.filter(item => Number(item.glucose) > 0))
  if (glucose) rows.push({ label: 'Blood glucose', value: String(glucose.glucose), unit: 'mg/dL', category: glucoseCategory(glucose.glucose, glucose.glucoseContext) })
  const spo2 = newest(readings.filter(item => Number(item.spo2) > 0))
  if (spo2) rows.push({ label: 'Blood oxygen', value: String(spo2.spo2), unit: '%', category: spo2Category(spo2.spo2) })
  const temperature = newest(readings.filter(item => Number(item.tempC) > 0))
  if (temperature) rows.push({ label: 'Temperature', value: String(temperature.tempC), unit: '°C', category: temperatureCategory(temperature.tempC) })
  const breathing = newest(readings.filter(item => Number(item.respRate) > 0))
  if (breathing) rows.push({ label: 'Breathing rate', value: String(breathing.respRate), unit: '/min', category: null })

  const adherence = medicationAdherence(medications, medicationLogs, Math.min(7, span), end)
  const symptomReport = symptomSummary(symptoms, span, end)
  const trialRows = trials
    .map(trial => trialSummary(trial, symptoms, foodsByDate, end))
    .filter(Boolean)

  return {
    profileName: profile?.name || 'You',
    days: span,
    start,
    end,
    readings: readings.length,
    vitals: rows,
    averages: {
      systolic: vitalAverage(vitals, 'systolic', Math.min(7, span), end),
      diastolic: vitalAverage(vitals, 'diastolic', Math.min(7, span), end),
      pulse: vitalAverage(vitals, 'pulse', Math.min(7, span), end),
    },
    medications: {
      active: adherence.active,
      taken: adherence.taken,
      expected: adherence.expected,
      pct: adherence.pct,
    },
    symptoms: {
      days: span,
      total: symptomReport.total,
      top: symptomReport.top,
    },
    trials: trialRows,
  }
}

/** Plain-text form of healthReportModel, ready to paste into a message. */
export function healthReportText(model) {
  if (!model) return ''
  const lines = []
  lines.push(`${APP_NAME} · Health summary`)
  const short = { day: 'numeric', month: 'short' }
  lines.push(`${model.profileName} · ${prettyDate(model.start, short)} – ${prettyDate(model.end, short)} · ${model.days} days`)
  lines.push('')

  lines.push('VITALS')
  if (model.vitals.length) {
    for (const row of model.vitals) {
      lines.push(`${row.label}: ${row.value} ${row.unit}${row.category?.label ? ` · ${row.category.label}` : ''}`)
    }
  } else {
    lines.push('No readings in this period.')
  }
  const averages = []
  if (model.averages.systolic != null && model.averages.diastolic != null) averages.push(`${model.averages.systolic}/${model.averages.diastolic} mmHg`)
  if (model.averages.pulse != null) averages.push(`pulse ${model.averages.pulse} bpm`)
  lines.push(`7-day average: ${averages.length ? averages.join(' · ') : 'not enough readings'}`)
  lines.push('')

  const meds = model.medications
  lines.push('MEDICATIONS (7 days)')
  lines.push(meds.active
    ? `${meds.taken} of ${meds.expected} doses ticked (${meds.pct}%) across ${meds.active} medicine${meds.active === 1 ? '' : 's'}`
    : 'No medicines tracked.')
  lines.push('')

  lines.push(`SYMPTOMS (${model.symptoms.days} days)`)
  lines.push(model.symptoms.top.length
    ? `${model.symptoms.total} note${model.symptoms.total === 1 ? '' : 's'} · ${model.symptoms.top.map(item => `${item.name} ${item.count}×`).join(', ')}`
    : 'No symptoms noted.')
  lines.push('')

  lines.push('SYMPTOM TRIALS')
  if (model.trials.length) {
    for (const trial of model.trials) {
      const status = trial.status === 'completed' ? 'completed' : `${trial.elapsedDays} of ${trial.days} days`
      lines.push(`${trial.symptom} vs ${trial.foodName} · ${status}`)
      lines.push(`  symptom days ${trial.symptomDays} · suspect-free ${trial.adherencePct == null ? '—' : `${trial.adherencePct}%`} · baseline ${trial.baselineRate}% → trial ${trial.trialRate}% (${trial.change > 0 ? '+' : ''}${trial.change} pts)`)
    }
  } else {
    lines.push('No trials recorded.')
  }
  lines.push('')
  lines.push(`Generated locally by ${APP_NAME} · CensorisLabs. Personal notes and pattern counts, not a diagnosis or medical advice.`)
  return lines.join('\n')
}

/** Seven (or N) days of step totals plus the goal-day and active-minute picture. */
export function stepSummary(profile, end = todayKey(), days = 7) {
  const entries = []
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = addDays(end, -offset)
    const movement = movementForDay(getDay(date, false), profile)
    entries.push({
      date,
      steps: movement.steps,
      goal: movement.stepGoal,
      met: movement.steps >= movement.stepGoal && movement.stepGoal > 0,
      distanceKm: movement.distanceKm,
      activeMinutes: movement.minutes,
      creditKcal: movement.stepCreditKcal,
    })
  }
  const logged = entries.filter(entry => entry.steps > 0)
  const total = entries.reduce((sum, entry) => sum + entry.steps, 0)
  return {
    days,
    entries,
    logged: logged.length,
    total,
    average: logged.length ? Math.round(total / logged.length) : 0,
    best: entries.reduce((max, entry) => Math.max(max, entry.steps), 0),
    goalDays: entries.filter(entry => entry.met).length,
    activeMinutes: Math.round(entries.reduce((sum, entry) => sum + entry.activeMinutes, 0)),
    distanceKm: Math.round(entries.reduce((sum, entry) => sum + entry.distanceKm, 0) * 10) / 10,
  }
}
