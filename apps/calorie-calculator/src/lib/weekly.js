// Weekly review: the last seven days compared with the seven before, plus the
// wins, watchouts and one next step worth acting on. Everything is computed
// from local entries; nothing is stored or sent anywhere.
import { addDays, prettyDate, todayKey, MEAL_IDS } from './store.js'
import { dayTotals, scoreDay, targetsFor, round } from './calc.js'
import { APP_NAME } from '../shared/brand.js'

const sum = values => values.reduce((total, value) => total + value, 0)
const mean = values => (values.length ? sum(values) / values.length : 0)

// The rows shown side by side. `needsLogs` marks averages that would read as
// zero when the earlier week was simply not logged.
const COMPARISONS = [
  { key: 'avgKcal', label: 'Average intake', unit: 'kcal', needsLogs: true },
  { key: 'avgProtein', label: 'Average protein', unit: 'g', needsLogs: true },
  { key: 'avgScore', label: 'Average score', unit: '/100', needsLogs: true },
  { key: 'loggedDays', label: 'Days logged', unit: 'days' },
  { key: 'proteinDays', label: 'Protein goal days', unit: 'days' },
  { key: 'waterGoalDays', label: 'Water goal days', unit: 'days' },
  { key: 'stepAverage', label: 'Average steps', unit: 'steps' },
  { key: 'stepGoalDays', label: 'Step goal days', unit: 'days' },
  { key: 'exerciseMinutes', label: 'Exercise', unit: 'min' },
]

function windowDates(end, days) {
  return Array.from({ length: days }, (_, index) => addDays(end, index - days + 1))
}

function summarizeWindow(profile, dates, dayMap, planMap) {
  const targets = targetsFor(profile)
  const rows = dates.map(date => {
    const day = dayMap[date] || null
    const totals = dayTotals(profile, day)
    return {
      date,
      day,
      totals,
      score: totals.food.kcal > 0 ? scoreDay(profile, day).score : 0,
    }
  })
  const logged = rows.filter(row => row.totals.food.kcal > 0)
  const stepDays = rows.filter(row => Number(row.day?.steps) > 0)
  const stepGoal = Number(profile.stepGoal) || 8000

  let planned = 0
  let matched = 0
  for (const row of rows) {
    const plan = planMap[row.date]
    if (!plan) continue
    for (const meal of MEAL_IDS) {
      for (const item of plan[meal] || []) {
        planned += 1
        if ((row.day?.meals?.[meal] || []).some(entry => entry.foodId === item.foodId)) matched += 1
      }
    }
  }

  const weighIns = (profile.weights || [])
    .filter(item => item && item.date >= dates[0] && item.date <= dates[dates.length - 1])
    .sort((a, b) => a.date.localeCompare(b.date))
  const first = weighIns[0] || null
  const last = weighIns[weighIns.length - 1] || null
  const best = [...logged].sort((a, b) => b.score - a.score || a.date.localeCompare(b.date))[0] || null

  return {
    start: dates[0],
    end: dates[dates.length - 1],
    days: dates.length,
    loggedDays: logged.length,
    avgKcal: Math.round(mean(logged.map(row => row.totals.food.kcal))),
    avgProtein: Math.round(mean(logged.map(row => row.totals.food.p))),
    avgWater: Math.round(mean(rows.map(row => Number(row.day?.water) || 0))),
    avgScore: Math.round(mean(logged.map(row => row.score))),
    proteinDays: logged.filter(row => row.totals.food.p >= targets.protein).length,
    waterGoalDays: rows.filter(row => (Number(row.day?.water) || 0) >= targets.water).length,
    stepAverage: stepDays.length ? Math.round(mean(stepDays.map(row => Number(row.day.steps)))) : 0,
    stepGoalDays: rows.filter(row => (Number(row.day?.steps) || 0) >= stepGoal).length,
    exerciseMinutes: Math.round(sum(rows.map(row => sum((row.day?.exercise || []).map(item => Number(item.minutes) || 0))))),
    weighIns: weighIns.length,
    weightStart: first ? round(Number(first.kg), 1) : null,
    weightEnd: last ? round(Number(last.kg), 1) : null,
    weightChange: weighIns.length >= 2 ? round(Number(last.kg) - Number(first.kg), 1) : null,
    plannedItems: planned,
    matchedItems: matched,
    planPct: planned ? Math.round(matched / planned * 100) : null,
    bestDay: best ? { date: best.date, score: best.score } : null,
  }
}

function weightAligned(goal, change) {
  if (change == null) return null
  if (goal === 'gain') return change > 0.1
  if (goal === 'maintain') return Math.abs(change) <= 0.3
  return change < -0.1
}

function addWin(list, key, label, detail) {
  list.push({ key, label, detail })
}

function addWatchout(list, key, label, detail) {
  list.push({ key, label, detail })
}

function pickNextStep({ current, targets, span, goal }) {
  const targetDays = Math.max(5, span - 2)
  if (current.loggedDays === 0) {
    return {
      key: 'start-logging',
      title: 'Log one meal today',
      detail: 'One food entry is enough to give the next review something to compare.',
    }
  }
  if (current.loggedDays < targetDays) {
    const missing = targetDays - current.loggedDays
    return {
      key: 'log-more',
      title: `Log ${missing} more day${missing === 1 ? '' : 's'} this week`,
      detail: `You logged ${current.loggedDays} of ${span} days. Log a meal you already eat rather than a perfect day.`,
    }
  }
  if (current.weighIns === 0) {
    return {
      key: 'weigh-in',
      title: 'Add one weigh-in',
      detail: 'A single reading a week keeps the trend honest; the review will compare it with this week.',
    }
  }
  if (current.avgKcal > 0 && current.avgKcal < 1200) {
    return {
      key: 'eat-enough',
      title: 'Add food, not just logging',
      detail: `${current.avgKcal} kcal a day is very low. Very low weeks can cost muscle and energy.`,
    }
  }
  if (current.proteinDays < Math.ceil(span / 2)) {
    return {
      key: 'protein',
      title: 'Add a protein anchor',
      detail: 'Protein at breakfast and one dal, egg, paneer or curd portion at lunch is the easiest way to close the gap.',
    }
  }
  if (current.waterGoalDays === 0) {
    return {
      key: 'water',
      title: 'Hit the water guide once',
      detail: `Aim for ${targets.water} ml on one day this week. A bottle you can see beats a reminder.`,
    }
  }
  if (current.stepAverage > 0 && current.stepGoalDays === 0) {
    return {
      key: 'steps',
      title: 'Take one 20-minute walk',
      detail: 'One deliberate walk is a repeatable start; the step goal can follow.',
    }
  }
  if (current.avgKcal > targets.kcal * 1.1) {
    return {
      key: 'calories',
      title: 'Trim one habitual extra',
      detail: `Average intake was ${current.avgKcal} kcal against a ${targets.kcal} kcal target. Pick one snack or portion to shrink, not the whole week.`,
    }
  }
  if (goal === 'lose' && current.weightChange != null && current.weightChange > 0.3) {
    return {
      key: 'trend',
      title: 'Check the trend, not one day',
      detail: 'A small weight gain is often water and salt. Review targets only if the next week moves the same way.',
    }
  }
  return {
    key: 'steady',
    title: 'Repeat what worked',
    detail: 'The week held together. Keep the same meal rhythm instead of adding new rules.',
  }
}

/**
 * Compare the last `span` days with the `span` days before them.
 *
 * `dayMap` is keyed by date and holds the day objects; `planMap` holds any
 * planned meals. Missing entries are treated as unlogged days.
 */
export function weeklyReviewModel({
  profile,
  days = {},
  plans = {},
  end = todayKey(),
  span = 7,
} = {}) {
  const length = Math.max(1, Number(span) || 7)
  const currentDates = windowDates(end, length)
  const previousEnd = addDays(currentDates[0], -1)
  const previousDates = windowDates(previousEnd, length)
  const current = summarizeWindow(profile, currentDates, days, plans)
  const previous = summarizeWindow(profile, previousDates, days, plans)
  const targets = targetsFor(profile)
  const goal = profile?.goal || 'lose'

  const comparisons = COMPARISONS.map(field => {
    const available = !field.needsLogs || previous.loggedDays > 0
    const value = current[field.key]
    const before = previous[field.key]
    return {
      key: field.key,
      label: field.label,
      unit: field.unit,
      current: value,
      previous: available ? before : null,
      delta: available ? value - before : null,
    }
  })

  const wins = []
  const watchouts = []
  const targetDays = Math.max(5, length - 2)

  if (current.loggedDays >= targetDays) {
    addWin(wins, 'consistency', 'Steady logging', `${current.loggedDays} of ${length} days logged.`)
  } else if (current.loggedDays > 0 && current.loggedDays <= 3) {
    addWatchout(watchouts, 'consistency', 'Thin week', `Only ${current.loggedDays} of ${length} days logged.`)
  }

  if (current.proteinDays >= Math.max(4, Math.ceil(length / 2))) {
    addWin(wins, 'protein', 'Protein on target', `${current.proteinDays} days at ${targets.protein} g or more.`)
  } else if (current.loggedDays > 0 && current.proteinDays <= 1) {
    addWatchout(watchouts, 'protein', 'Protein slipped', `${current.proteinDays} day${current.proteinDays === 1 ? '' : 's'} on target.`)
  }

  const aligned = weightAligned(goal, current.weightChange)
  if (current.weighIns >= 2) {
    if (aligned) {
      addWin(wins, 'weight', 'Trend in the right direction', `${current.weightChange > 0 ? '+' : ''}${current.weightChange} kg across ${current.weighIns} weigh-ins.`)
    } else {
      addWatchout(watchouts, 'weight', 'Trend moved the other way', `${current.weightChange > 0 ? '+' : ''}${current.weightChange} kg across ${current.weighIns} weigh-ins.`)
    }
  } else if (current.loggedDays > 0) {
    addWatchout(watchouts, 'weight', 'No weigh-in this week', 'Two readings are needed to show a change.')
  }

  if (current.waterGoalDays >= 5) {
    addWin(wins, 'water', 'Hydration held', `${current.waterGoalDays} days at the ${targets.water} ml guide.`)
  } else if (current.loggedDays > 0 && current.waterGoalDays === 0) {
    addWatchout(watchouts, 'water', 'No hydration goal day', `No day reached ${targets.water} ml.`)
  }

  if (current.stepGoalDays >= 4) {
    addWin(wins, 'steps', 'Steps moved', `${current.stepGoalDays} days at the step goal.`)
  } else if (current.stepAverage > 0 && current.stepGoalDays === 0) {
    addWatchout(watchouts, 'steps', 'Steps below goal', `Average ${current.stepAverage} steps, no goal day.`)
  }

  if (current.avgScore >= 75) {
    addWin(wins, 'score', 'Strong days', `Average score ${current.avgScore}/100.`)
  }

  if (current.avgKcal > 0 && current.avgKcal < 1200) {
    addWatchout(watchouts, 'under', 'Very low intake', `Average ${current.avgKcal} kcal on logged days.`)
  } else if (current.avgKcal > targets.kcal * 1.1) {
    addWatchout(watchouts, 'over', 'Above target', `Average ${current.avgKcal} kcal against ${targets.kcal} kcal.`)
  }

  if (current.plannedItems >= 3 && current.planPct != null && current.planPct >= 70) {
    addWin(wins, 'plan', 'Plan followed', `${current.matchedItems} of ${current.plannedItems} planned foods logged.`)
  }

  return {
    profileName: profile?.name || 'You',
    goal,
    span: length,
    start: current.start,
    end: current.end,
    previousStart: previous.start,
    previousEnd: previous.end,
    targets,
    current,
    previous,
    comparisons,
    wins: wins.slice(0, 4),
    watchouts: watchouts.slice(0, 4),
    nextStep: pickNextStep({ current, targets, span: length, goal }),
  }
}

const signed = value => `${value > 0 ? '+' : ''}${value}`

/** Plain-text form of weeklyReviewModel, ready to paste into a message. */
export function weeklyReviewText(review) {
  if (!review) return ''
  const short = { day: 'numeric', month: 'short' }
  const lines = []
  const week = `${prettyDate(review.start, short)} – ${prettyDate(review.end, short)}`
  const before = `${prettyDate(review.previousStart, short)} – ${prettyDate(review.previousEnd, short)}`
  lines.push(`${APP_NAME} · Week in review`)
  lines.push(`${review.profileName} · ${week}`)
  lines.push('')
  lines.push(`${review.current.loggedDays} of ${review.span} days logged · ${review.current.avgKcal} kcal average on logged days · score ${review.current.avgScore}/100`)
  lines.push(`Protein target ${review.current.proteinDays} days · water goal ${review.current.waterGoalDays} days · steps goal ${review.current.stepGoalDays} days`)
  const weight = review.current.weighIns >= 2
    ? `${signed(review.current.weightChange)} kg across ${review.current.weighIns} weigh-ins`
    : review.current.weighIns === 1 ? 'One weigh-in, no change yet' : 'No weigh-ins'
  lines.push(weight)
  lines.push('')

  lines.push(`AGAINST LAST WEEK (${before})`)
  const comparable = review.comparisons.filter(row => row.previous != null)
  if (comparable.length) {
    for (const row of comparable) {
      lines.push(`${row.label}: ${row.current}${row.unit ? ` ${row.unit}` : ''} vs ${row.previous}${row.unit ? ` ${row.unit}` : ''} (${signed(row.delta)})`)
    }
  } else {
    lines.push('Last week has no logs to compare.')
  }
  lines.push('')

  lines.push('WINS')
  lines.push(review.wins.length ? review.wins.map(row => `${row.label} — ${row.detail}`).join('\n') : 'Nothing stood out this week, and that is allowed.')
  lines.push('')

  lines.push('WORTH WATCHING')
  lines.push(review.watchouts.length ? review.watchouts.map(row => `${row.label} — ${row.detail}`).join('\n') : 'No watchouts this week.')
  lines.push('')

  lines.push('NEXT STEP')
  lines.push(`${review.nextStep.title} — ${review.nextStep.detail}`)
  lines.push('')
  lines.push(`Generated locally by ${APP_NAME} · CensorisLabs. Personal notes, not medical advice.`)
  return lines.join('\n')
}
