import {
  getProfile,
  getDay,
  foodList,
  foodAllowed,
  findFood,
  update,
  setWellbeing,
  addEntry,
  makeEntry,
  logWater,
  removeExercise,
  profileStats,
  persist,
  state,
  MEALS,
  relativeDate,
  todayKey,
} from '../lib/store.js'
import { APP_NAME } from '../shared/brand.js'
import {
  targetsFor,
  dayTotals,
  scoreDay,
  fastingProgress,
  microTargetsFor,
  formatVolume,
  round,
  percent,
} from '../lib/calc.js'
import {
  icon,
  ring,
  fmt,
  esc,
  bar,
  toast,
  timeLabel,
} from '../lib/ui.js'
import { on, refresh, go, goProgress, ui } from '../lib/runtime.js'
import { openFoodPicker, openQuickAdd, openPortion, openScanHub } from '../lib/dialogs-food.js'
import { deviceStepCounterAvailable, startDeviceSteps, watchDeviceSteps } from '../lib/steps.js'
import { movementForDay, burnBasisLabel } from '../lib/movement.js'
import {
  openExercise,
  openStepSettings,
  openExerciseSuggest,
  openStepsLog,
  openWaterLog,
  openWeightLog,
  openFasting,
  openBurnLog,
  openCopyDay,
  openTemplateSave,
  openReport,
  openShortcuts,
} from '../lib/dialogs-app.js'

function mealLabel(meal) {
  return meal === 'snacks' ? 'snack' : meal
}

function mealForNow() {
  const hour = new Date().getHours()
  if (hour < 11) return 'breakfast'
  if (hour < 16) return 'lunch'
  if (hour < 21) return 'dinner'
  return 'snacks'
}

function openLoggedEntry(date, meal, id) {
  const day = getDay(date, false)
  const entry = (day.meals[meal] || []).find(item => item.id === id)
  if (!entry) return
  const food = entry.foodId ? findFood(entry.foodId) : null
  if (food) openPortion(food, { date, meal, entry })
  else openQuickAdd({ date, meal, entry })
}

function suggestionFoods(profile, remaining, proteinGap) {
  const allowance = remaining > 400 ? remaining * 0.75 : Math.max(140, remaining)
  const pool = foodList()
    .filter(food => foodAllowed(food, profile))
    .filter(food => food.kcal > 20 && food.kcal <= Math.max(allowance, 120))
  if (proteinGap > 12) {
    return [...pool].sort((a, b) => (b.p / Math.max(1, b.kcal)) - (a.p / Math.max(1, a.kcal))).slice(0, 3)
  }
  return [...pool].sort((a, b) => a.kcal - b.kcal).slice(0, 3)
}

function suggestedPlate(profile, totals, meal) {
  const remaining = Math.max(0, totals.remaining)
  const empty = { items: [], kcal: 0, p: 0, c: 0, f: 0, budget: 0, note: 'Nothing left to spend today — log a light snack or call it done.' }
  if (remaining < 180) return empty

  const budget = Math.min(remaining, meal === 'snacks' ? 320 : meal === 'breakfast' ? 450 : 700)
  const pool = foodList().filter(food => foodAllowed(food, profile))
  const proteinGap = Math.max(0, totals.targets.protein - totals.food.p)

  const best = (cats, test = () => true) => pool
    .filter(food => cats.includes(food.cat) && test(food))
    .sort((a, b) => (b.p * 100 / Math.max(1, b.kcal)) - (a.p * 100 / Math.max(1, a.kcal)))[0] || null

  const proteinCats = meal === 'breakfast' ? ['Dairy & eggs', 'Breakfast'] : ['Protein', 'Dals & legumes', 'Indian mains', 'Dairy & eggs']
  const proteinPick = best(proteinCats, food => food.kcal > 20 && food.kcal <= 300) || best(['Protein', 'Dals & legumes'])
  const carbPick = proteinGap > 60
    ? best(['Rice & grains', 'Bread & bakery'], food => food.kcal <= 150)
    : best(['Rice & grains', 'Bread & bakery', 'Breakfast'], food => food.kcal <= 220)
  const vegPick = pool.filter(food => ['Vegetables', 'Fruits'].includes(food.cat) && food.kcal <= 70)
    .sort((a, b) => b.fib - a.fib)[0] || null

  const items = []
  for (const [food, share] of [[proteinPick, 0.45], [carbPick, 0.35], [vegPick, 0.2]]) {
    if (!food) continue
    const grams = Math.round(budget * share / Math.max(1, food.kcal) * 100 / 10) * 10
    items.push({ food, g: Math.min(250, Math.max(40, grams)) })
  }
  if (!items.length) return empty

  const sum = items.reduce((acc, item) => {
    const scale = item.g / 100
    return {
      kcal: acc.kcal + Math.round(item.food.kcal * scale),
      p: acc.p + Math.round(item.food.p * scale * 10) / 10,
      c: acc.c + Math.round(item.food.c * scale * 10) / 10,
      f: acc.f + Math.round(item.food.f * scale * 10) / 10,
    }
  }, { kcal: 0, p: 0, c: 0, f: 0 })

  return {
    ...sum,
    items,
    budget,
    note: proteinGap > 25
      ? `Protein is ${Math.round(proteinGap)} g short, so this plate leads with it.`
      : `Built to fit about ${budget} kcal of what is left.`,
  }
}




// Step burn lives in lib/movement.js so every screen uses the same model.
const stepBurnOf = (day, profile) => movementForDay(day, profile).stepCreditKcal

function dailyInsight(targets, totals, day, score, isToday) {
  const entries = MEALS.reduce((sum, meal) => sum + totals.meals[meal.id].entries.length, 0)
  const proteinLeft = Math.max(0, targets.protein - totals.food.p)
  if (!entries) return 'Start with something you actually enjoy. A protein-forward first meal makes the rest of the day easier to steer.'
  if (!isToday) return `${entries} entries on this day. Browse the diary to edit portions or copy the day into today.`
  if (totals.remaining < -80) return `You are ${fmt(Math.abs(totals.remaining))} kcal over target. No punishment needed — a walk, water and a lighter next meal are enough.`
  if (totals.remaining < 120) return `You are close to target with ${fmt(totals.remaining)} kcal left. Fruit, curd or a small protein portion can close the day comfortably.`
  if (proteinLeft > 25 && totals.remaining > 200) return `${fmt(totals.remaining)} kcal and ${fmt(proteinLeft)} g protein are still available. Lean protein, dal or paneer would balance the day.`
  if (score.score >= 85) return 'A balanced day: calories, protein, fibre and water are all close to target. Repeat what worked.'
  return `${fmt(totals.remaining)} kcal left. Fibre is at ${percent(totals.food.fib, targets.fiber)}% — vegetables or fruit are a useful next add.`
}

function entryRow(entry, meal) {
  return `<button type="button" class="kc-entry-row" data-action="today:entry" data-meal="${meal}" data-id="${esc(entry.id)}">
    <span class="kc-entry-main"><span class="kc-entry-name">${esc(entry.name)}<small>${esc(entry.portionLabel)} · ${timeLabel(entry.at)}</small></span><span class="kc-entry-kcal">${fmt(entry.nutrients.kcal)}<small>kcal</small></span>${icon('chevron')}</span>
  </button>`
}

function moodButtons(day) {
  const moods = [['😞', 1, 'Low'], ['😐', 2, 'Okay'], ['🙂', 3, 'Good'], ['😄', 4, 'Great']]
  return moods.map(([emoji, value, label]) => `<button type="button" class="kc-mood ${day.mood === value ? 'is-active' : ''}" data-action="today:mood" data-value="${value}" aria-label="Mood: ${label}" aria-pressed="${day.mood === value}"><span>${emoji}</span><small>${label}</small></button>`).join('')
}

function scaleButtons(field, value, labels) {
  return labels.map((label, index) => `<button type="button" class="kc-scale-dot ${value === index + 1 ? 'is-active' : ''}" data-action="today:${field}" data-value="${index + 1}" aria-label="${label}" aria-pressed="${value === index + 1}">${index + 1}</button>`).join('')
}

export function renderToday(root) {
  const profile = getProfile()
  const targets = targetsFor(profile)
  const day = getDay(ui.date)
  const totals = dayTotals(profile, day)
  const score = scoreDay(profile, day)
  const streak = profileStats(profile.id)
  const fasting = fastingProgress(day)
  const isToday = ui.date === todayKey()
  const waterPct = percent(day.water || 0, targets.water)
  const suggestions = suggestionFoods(profile, totals.remaining, targets.protein - totals.food.p)
  const unitLabel = state.settings.units === 'imperial' ? 'fl oz' : 'ml'
  const waterLabel = state.settings.units === 'imperial' ? `${formatVolume(day.water || 0, 'imperial')} of ${formatVolume(targets.water, 'imperial')}` : `${fmt(day.water || 0)} ml of ${fmt(targets.water)} ml`
  const plate = suggestedPlate(profile, totals, mealForNow())
  const stepGoal = Number(profile.stepGoal) || 8000
  const movement = totals.movement
  const noteId = 'day-note'
  const waterStep = Math.max(1, Math.round(targets.water / 10))

  root.innerHTML = `<div class="kc-view kc-today">
    ${!isToday ? `<p class="kc-day-context">${icon('calendar')} Viewing ${esc(relativeDate(ui.date))}. New entries go to this day.</p>` : ''}
    <section class="kc-card kc-summary">
      <div class="kc-summary__top">
        <div class="kc-summary__stats">
          <div class="kc-summary__headline">
            <div class="kc-summary__value"><strong>${fmt(totals.food.kcal)}</strong><span>/${fmt(totals.targets.kcal)}</span></div>
            <h2>Calories eaten</h2>
            <p>${totals.remaining < 0 ? `${fmt(Math.abs(totals.remaining))} kcal over your budget` : `${fmt(totals.remaining)} kcal left`}${totals.burned ? ` · ${fmt(totals.burned)} earned` : ''}</p>
          </div>
        </div>
        <div class="kc-summary__ring ${totals.remaining < 0 ? 'is-over' : ''}">
          ${ring(totals.pct, `<strong>${percent(totals.food.kcal, targets.kcal)}%</strong><small>${totals.remaining < 0 ? 'over' : 'of target'}</small>`, { size: 104, thickness: 8, tone: totals.remaining < 0 ? 'danger' : 'accent' })}
        </div>
      </div>
      <div class="kc-logsheet">
        <div class="kc-logsheet__chips">
          <button type="button" class="kc-chip" data-action="today:exercise" data-minutes="30">Run 30 mins</button>
          <button type="button" class="kc-chip" data-action="today:exercise" data-minutes="50">Walk 50 mins</button>
          <button type="button" class="kc-chip" data-action="today:exercise" data-minutes="60">Gym 60 mins</button>
        </div>
        <p class="kc-logsheet__label">Log food or exercise</p>
        <div class="kc-logsheet__row">
          <button type="button" class="kc-round" data-action="today:add" aria-label="Add food">${icon('plus')}</button>
          <label class="kc-logsheet__meal">${icon('utensils')}<select id="kc-quick-meal" aria-label="Meal">${MEALS.map(meal => `<option value="${meal.id}" ${mealForNow() === meal.id ? 'selected' : ''}>${meal.name}</option>`).join('')}</select></label>
          <button type="button" class="kc-round" data-action="today:exercise-suggest" aria-label="Suggest exercise">${icon('flame')}</button>
          <button type="button" class="kc-round" data-action="today:scan" aria-label="Scan a barcode or label">${icon('barcode')}</button>
        </div>
        <button type="button" class="kc-text-btn" data-action="today:quick">${icon('plus')} Quick add without a food</button>
      </div>
    </section>

    <div class="kc-macro-grid">
      ${[
        { label: 'Protein', value: totals.food.p, target: targets.protein, tone: 'protein', unit: 'g' },
        { label: 'Carbs', value: totals.food.c, target: targets.carbs, tone: 'carb', unit: 'g' },
        { label: 'Fat', value: totals.food.f, target: targets.fat, tone: 'fat', unit: 'g' },
        { label: 'Fibre', value: totals.food.fib, target: targets.fiber, tone: 'fibre', unit: 'g' },
      ].map(macro => `<article class="kc-macro-card kc-tone-${macro.tone}">
        <div class="kc-macro-card__head"><b>${fmt(macro.value, 0)}<small>/${fmt(macro.target)}${macro.unit}</small></b></div>
        <p>${macro.label} eaten</p>
        <div class="kc-macro-card__ring">${ring(percent(macro.value, macro.target), icon(macro.label === 'Protein' ? 'dumbbell' : macro.label === 'Fibre' ? 'leaf' : 'flame'), { size: 54, thickness: 5, tone: macro.tone === 'protein' ? 'protein' : macro.tone === 'carb' ? 'carb' : macro.tone === 'fat' ? 'fat' : 'fibre' })}</div>
      </article>`).join('')}
    </div>

    <section class="kc-card kc-planner-strip">
      <div class="kc-planner-strip__copy"><p class="kc-eyebrow">MEAL PLANNER</p><h3>${plate.items.length ? `A balanced ${mealLabel(mealForNow())}` : 'No room for a full plate'}</h3><p>${esc(plate.note)}</p></div>
      <div class="kc-planner-strip__actions">${plate.items.length ? `<button type="button" class="kc-btn kc-btn--sm" data-action="today:plan-log">${icon('check')} Log ${fmt(plate.kcal)} kcal</button>` : ''}<button type="button" class="kc-text-btn" data-action="today:plan">${icon('calendar')} Open planner</button></div>
    </section>

    <div class="kc-action-trio">
      <button type="button" class="kc-action" data-action="today:weight">${icon('scale')}<span>Log weight</span></button>
      <button type="button" class="kc-action" data-action="today:history">${icon('book')}<span>Meal history</span></button>
      <button type="button" class="kc-action" data-action="today:water-log">${icon('water')}<span>Log water</span></button>
    </div>

    <div class="kc-quick-cards">
      <section class="kc-card kc-quick-card">
        <div class="kc-quick-card__head"><span>Water</span><b>${fmt(day.water || 0)}<small> / ${fmt(targets.water)} ml</small></b></div>
        <div class="kc-water-dots" aria-hidden="true">${Array.from({ length: 10 }, (_, index) => `<i class="${(day.water || 0) >= waterStep * (index + 1) ? 'is-on' : ''}"></i>`).join('')}</div>
        <div class="kc-quick-card__actions"><button type="button" class="kc-chip" data-action="today:water" data-amount="250">+250 ml</button><button type="button" class="kc-chip" data-action="today:water" data-amount="500">+500 ml</button></div>
      </section>
      <section class="kc-card kc-quick-card">
        <div class="kc-quick-card__head"><span>Burned</span><b>${fmt(day.burnKcal != null ? day.burnKcal : totals.burned)}<small> kcal</small></b></div>
        <p class="kc-quick-card__note">${day.burnKcal != null ? 'Daily burn set' : movement.steps ? `${fmt(movement.steps)} steps` : 'Set the day\'s burn'}</p>
        <div class="kc-quick-card__actions"><button type="button" class="kc-chip" data-action="today:burn-set">Set burn</button><button type="button" class="kc-chip" data-action="today:exercise">Exercise</button></div>
      </section>
    </div>

    <section class="kc-card kc-meals-mini">
      <div class="kc-card__head"><div><p class="kc-eyebrow">MEALS</p><h3>${fmt(totals.food.kcal)} kcal today</h3></div><button type="button" class="kc-text-btn" data-action="today:plan">Plan the week</button></div>
      <div class="kc-meals-mini__list">${MEALS.map(meal => {
        const mealTotals = totals.meals[meal.id]
        return `<button type="button" class="kc-meals-mini__row" data-action="today:add" data-meal="${meal.id}">
          <span class="kc-meal-icon kc-tone-${meal.id}">${icon(meal.icon)}</span>
          <span class="kc-meals-mini__name"><b>${meal.name}</b><small>${mealTotals.entries.length ? `${mealTotals.entries.length} item${mealTotals.entries.length === 1 ? '' : 's'}` : 'Nothing logged'}</small></span>
          <em>${fmt(mealTotals.totals.kcal)} kcal</em>
          <span class="kc-meals-mini__plus">${icon('plus')}</span>
        </button>`
      }).join('')}</div>
      <div class="kc-planner-foot"><button type="button" class="kc-btn kc-btn--ghost" data-action="today:diary">${icon('book')} Open diary</button><button type="button" class="kc-btn" data-action="today:report">${icon('print')} Daily report</button></div>
    </section>

    <details class="kc-fold">
      <summary>${icon('chart')} More details, habits and notes</summary>
      <div class="kc-fold__body">
    <section class="kc-card kc-movement-card">
      <div class="kc-card__head"><div><p class="kc-eyebrow">MOVEMENT</p><h3>${fmt(totals.burned)} kcal credit</h3><p>${movement.steps ? `${fmt(movement.steps)} steps · ${fmt(movement.distanceKm, 2)} km · ${fmt(movement.minutes)} min walking` : 'No steps logged'} · ${day.sleep ? `${fmt(day.sleep, 1)} h sleep` : 'Sleep not logged'}</p></div><div class="kc-card__head-actions"><button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" data-action="today:step-settings">${icon('settings')} Steps setup</button><button type="button" class="kc-btn kc-btn--soft kc-btn--sm" data-action="today:exercise">${icon('plus')} Log exercise</button></div></div>
      <div class="kc-step-stats">
        <div class="kc-step-ring">${ring(Math.min(100, movement.goalPct), `<strong>${fmt(movement.steps)}</strong><small>of ${fmt(movement.stepGoal)} steps</small>`, { size: 124, thickness: 10, tone: movement.goalPct >= 100 ? 'accent' : 'muted' })}</div>
        <div class="kc-step-figures">
          <div><span>Distance</span><b>${fmt(movement.distanceKm, 2)} km</b><small>${Math.round(movement.strideM * 100)} cm stride</small></div>
          <div><span>Active burn</span><b>${fmt(movement.activeKcal)} kcal</b><small>${fmt(movement.grossKcal)} incl. resting</small></div>
          <div><span>Credited to budget</span><b>${movement.stepCreditSuppressed ? 'Off' : `+${fmt(movement.stepCreditKcal)}`}</b><small>${movement.stepCreditSuppressed ? 'Step credit disabled' : `${fmt(movement.creditSteps)} of ${fmt(movement.steps)} steps`}</small></div>
          <div><span>Pace</span><b>${fmt(movement.speedKmh, 1)} km/h</b><small>${fmt(movement.cadence)} steps/min assumed</small></div>
        </div>
        ${bar(movement.steps, movement.stepGoal, 'accent')}
      </div>
      ${movement.walkSteps > 0 ? `<p class="kc-meta kc-meta--warn">${icon('info')} ${fmt(movement.walkSteps)} of these steps sit inside your logged ${fmt(movement.stepLikeMinutes)} min of walking or running, so they are covered by that session instead of being credited twice.</p>` : ''}
      ${movement.baselineSteps > 0 ? `<p class="kc-meta">${icon('info')} Your activity level already assumes about ${fmt(movement.baselineSteps)} everyday steps, so only steps beyond that add to the budget.</p>` : ''}
      <p class="kc-meta">${icon('info')} ${esc(burnBasisLabel(profile))}. Active burn excludes the resting metabolism your target already includes.</p>
      ${day.exercise.length ? `<div class="kc-exercise-list">${day.exercise.map(item => `<div class="kc-exercise-row"><span>${icon('activity')}<b>${esc(item.name)}</b><small>${item.minutes} min · ${item.kcal} kcal</small></span><button type="button" class="kc-icon-btn kc-icon-btn--danger" data-action="today:exercise-remove" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.name)}">${icon('close')}</button></div>`).join('')}</div>` : `<p class="kc-muted kc-small">Exercise is optional — never eat back a burn you did not earn. A walk still counts.</p>`}
      <div class="kc-inline-fields">
        <label class="kc-field kc-field--inline"><span>Steps</span><input id="today-steps" type="number" min="0" max="100000" step="100" value="${day.steps ?? ''}" placeholder="e.g. 8000"></label>
        <label class="kc-field kc-field--inline"><span>Sleep (h)</span><input id="today-sleep" type="number" min="0" max="24" step="0.5" value="${day.sleep != null ? round(day.sleep, 1) : ''}" placeholder="e.g. 7.5"></label>
        <label class="kc-field kc-field--inline"><span>Caffeine (mg)</span><input id="today-caffeine" type="number" min="0" max="2000" step="10" value="${day.caffeine ?? ''}" placeholder="e.g. 120"></label>
        <button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" data-action="today:weight">${icon('scale')} Weigh in</button>
        <button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" data-action="today:steps-add">${icon('footsteps')} Steps</button>
        <button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" data-action="today:step-settings">${icon('settings')} Step goal</button>
        <button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" data-action="today:steps-quick">+2,500 steps</button>
        ${deviceStepCounterAvailable() ? `<button type="button" class="kc-btn kc-btn--soft kc-btn--sm" data-action="today:steps-device">${icon('footsteps')} Sync device steps</button>` : ''}
      </div>
    </section>
    <section class="kc-card kc-balance-card">
      <div class="kc-card__head"><div><p class="kc-eyebrow">TODAY'S BALANCE</p><h3>Calories in vs target vs burned</h3><p>The simpler read of the day: food, your profile target, and movement credit.</p></div></div>
      <div class="kc-balance-grid">
        <div><span>Food eaten</span><b>${fmt(totals.food.kcal)}</b><small>kcal</small></div>
        <div><span>Your target</span><b>${fmt(totals.targets.kcal)}</b><small>kcal</small></div>
        <div><span>Movement credit</span><b class="kc-good">+${fmt(totals.burned)}</b><small>${fmt(movement.stepCreditKcal)} from steps · ${fmt(movement.exerciseCreditKcal)} exercise</small></div>
        <div><span>Budget with credit</span><b>${fmt(totals.budget)}</b><small>kcal</small></div>
        <div><span>Remaining</span><b class="${totals.remaining < 0 ? 'kc-bad' : 'kc-good'}">${fmt(totals.remaining)}</b><small>kcal</small></div>
      </div>
      <p class="kc-meta">Credit = active calories from your steps plus logged exercise, both net of resting metabolism. Change how steps are converted in Steps setup.</p>
    </section>

    <section class="kc-card kc-suggest-card">
      <div class="kc-card__head"><div><p class="kc-eyebrow">WHAT FITS</p><h3>${totals.remaining > 150 ? `${fmt(totals.remaining)} kcal still available` : 'Small, useful additions'}</h3><p>Higher-protein picks that fit your remaining budget.</p></div><button type="button" class="kc-text-btn" data-action="today:add" data-meal="${mealForNow()}">Browse all</button></div>
      <div class="kc-suggestion-grid">${suggestions.map(food => {
        const nutrients = { kcal: Math.round(food.kcal * food.serving.g / 100), p: round(food.p * food.serving.g / 100, 1) }
        return `<button type="button" class="kc-suggestion" data-action="today:suggest" data-food="${esc(food.id)}"><span class="kc-food-avatar">${esc(food.name.slice(0, 1))}</span><span><b>${esc(food.name)}</b><small>${esc(food.serving.label)} · ${fmt(nutrients.kcal)} kcal</small></span><span class="kc-suggestion__p">P ${fmt(nutrients.p, 1)} g</span></button>`
      }).join('') || '<p class="kc-muted">Add a few foods to get suggestions.</p>'}</div>
    </section>
    <div class="kc-two-col">
      <section class="kc-card kc-water-card">
        <div class="kc-card__head"><div><p class="kc-eyebrow">HYDRATION</p><h3>${state.settings.units === 'imperial' ? formatVolume(day.water || 0, 'imperial') : `${fmt(day.water || 0)} ml`}</h3><p>${state.settings.units === 'imperial' ? `${waterLabel}` : `${fmt(targets.water)} ml goal`}</p></div><span class="kc-water-icon">${icon('water')}</span></div>
        ${bar(day.water || 0, targets.water, 'water')}
        <div class="kc-water-actions"><button type="button" class="kc-chip" data-action="today:water" data-amount="250">+250 ml</button><button type="button" class="kc-chip" data-action="today:water" data-amount="500">+500 ml</button><button type="button" class="kc-chip" data-action="today:water-log">Custom</button><button type="button" class="kc-text-btn" data-action="today:water-undo">Undo</button></div>
        <p class="kc-meta">${waterPct}% of the daily guide · ${targets.water - (day.water || 0) > 0 ? `${fmt(targets.water - (day.water || 0))} ml to go` : targets.water - (day.water || 0) < 0 ? `${fmt(Math.abs(targets.water - (day.water || 0)))} ml over goal` : 'Goal reached'}</p>
      </section>
      <section class="kc-card kc-fast-card">
        <div class="kc-card__head"><div><p class="kc-eyebrow">FASTING WINDOW</p><h3>${fasting.active ? `${fasting.goalHours}:${24 - fasting.goalHours} · ${fasting.elapsedLabel}` : `${day.fasting?.goalHours || 16}:${24 - (day.fasting?.goalHours || 16)} window`}</h3><p>${fasting.active ? `Goal reached at ${fasting.endLabel}` : day.fasting?.end ? 'Fast completed' : 'Optional habit tool'}</p></div><span class="kc-water-icon">${icon('clock')}</span></div>
        ${bar(fasting.pct, 100, 'fast')}
        <div class="kc-water-actions"><button type="button" class="kc-chip" data-action="today:fast">${fasting.active ? 'View timer' : 'Start a fast'}</button><span class="kc-meta">${fasting.active ? `${fasting.pct}% of window` : 'Choose 12:12 to 20:4'}</span></div>
      </section>
    </div>

    <div class="kc-two-col">
      <section class="kc-card kc-score-card">
        <div class="kc-card__head"><div><p class="kc-eyebrow">DAILY SCORE</p><h3>${score.grade}</h3><p>Calories, protein, fibre, water and movement.</p></div><span class="kc-score-number">${score.score}</span></div>
        <div class="kc-score-parts">${score.parts.map(part => `<div><span>${esc(part.label)}</span><i><b style="width:${Math.round(part.score / part.max * 100)}%"></b></i><small>${part.score}/${part.max}</small></div>`).join('')}</div>
      </section>
      <section class="kc-card kc-micro-card">
        <div class="kc-card__head"><div><p class="kc-eyebrow">MICRONUTRIENTS</p><h3>Daily coverage</h3><p>Targets for your age and sex, from the foods logged on this day.</p></div><button type="button" class="kc-text-btn" data-action="today:diary">Diary</button></div>
        <div class="kc-micro-list">${microTargetsFor(profile).map(micro => {
          const value = totals.food.micros[micro.key] || 0
          return `<div class="kc-micro-row"><span>${esc(micro.label)}</span>${bar(value, micro.target, 'fibre')}<b>${fmt(value, value < 10 ? 1 : 0)} ${micro.unit}</b></div>`
        }).join('')}</div>
        <p class="kc-meta">General adult reference intakes; pregnancy and medical conditions need individual advice. Estimates only.</p>
      </section>
    </div>

    <section class="kc-card kc-wellbeing-card">
      <div class="kc-card__head"><div><p class="kc-eyebrow">HOW IT FELT</p><h3>Daily check-in</h3><p>Optional signals that numbers do not capture.</p></div></div>
      <div class="kc-wellbeing-grid">
        <div><span class="kc-form-label">Mood</span><div class="kc-moods">${moodButtons(day)}</div></div>
        <div><span class="kc-form-label">Energy</span><div class="kc-scale">${scaleButtons('energy', day.energy, ['Drained', 'Low', 'Okay', 'Good', 'Energised'])}</div></div>
        <div><span class="kc-form-label">Hunger</span><div class="kc-scale">${scaleButtons('hunger', day.hunger, ['Not hungry', 'Slight', 'Moderate', 'Strong', 'Very hungry'])}</div></div>
      </div>
    </section>

    <section class="kc-card kc-note-card">
      <div class="kc-card__head"><div><p class="kc-eyebrow">NOTES</p><h3>Anything worth remembering</h3><p>Meal context, cravings, a win. Saved on this device.</p></div><span class="kc-meta" id="note-status">${day.notes ? 'Saved locally' : ''}</span></div>
      <textarea id="${noteId}" class="kc-note-area" rows="3" maxlength="1200" placeholder="e.g. Lunch kept me full until 5pm. Add more protein at breakfast tomorrow.">${esc(day.notes || '')}</textarea>
      <div class="kc-note-foot"><button type="button" class="kc-text-btn" data-action="today:copy">${icon('copy')} Copy a day</button><button type="button" class="kc-text-btn" data-action="today:report">${icon('print')} Daily report</button><button type="button" class="kc-text-btn" data-action="today:shortcuts">${icon('info')} Shortcuts</button><button type="button" class="kc-text-btn" data-action="today:plan">${icon('calendar')} Meal plan</button></div>
    </section>

      </div>
    </details>

    <p class="kc-disclaimer">${APP_NAME} is an estimate and education tool, not medical advice. Needs vary with health, medication, pregnancy and activity. For clinical guidance, speak with a qualified professional.</p>
  </div>`

  const note = root.querySelector('#day-note')
  let timer = 0
  const saveNote = () => {
    const value = getDay(ui.date).notes
    if (value === note.value) return
    getDay(ui.date).notes = note.value
    persist()
    const status = root.querySelector('#note-status')
    if (status) status.textContent = 'Saved locally'
  }
  note?.addEventListener('input', () => {
    const status = root.querySelector('#note-status')
    if (status) status.textContent = 'Saving…'
    window.clearTimeout(timer)
    timer = window.setTimeout(saveNote, 600)
  })
  note?.addEventListener('blur', saveNote)

  const bindNumber = (selector, field) => {
    const input = root.querySelector(selector)
    input?.addEventListener('change', () => {
      const value = input.value === '' ? null : Math.max(0, Number(input.value) || 0)
      update(() => setWellbeing(field, value, ui.date), { label: `Update ${field}` })
    })
  }
  bindNumber('#today-steps', 'steps')
  bindNumber('#today-sleep', 'sleep')
  bindNumber('#today-caffeine', 'caffeine')
}

on('today:add', element => {
  const picker = typeof document !== 'undefined' ? document.getElementById('kc-quick-meal') : null
  openFoodPicker({ date: ui.date, meal: element.dataset.meal || picker?.value || mealForNow() })
})
on('today:scan', () => openScanHub({ date: ui.date, meal: mealForNow() }))
on('today:quick', () => openQuickAdd({ date: ui.date, meal: mealForNow() }))
on('today:entry', element => openLoggedEntry(ui.date, element.dataset.meal, element.dataset.id))
on('today:water', element => {
  const amount = Number(element.dataset.amount) || 250
  update(() => logWater(ui.date, amount), { label: 'Log water' })
  toast(`+${fmt(amount)} ml water`)
})
on('today:water-undo', () => {
  update(() => logWater(ui.date, -250), { label: 'Undo water' })
  toast('Removed 250 ml')
})
on('today:water-log', () => openWaterLog({ date: ui.date }))
on('today:exercise', element => openExercise({ date: ui.date, minutes: Number(element?.dataset?.minutes) || null }))
on('today:exercise-suggest', () => openExerciseSuggest({ date: ui.date }))
on('today:exercise-remove', element => {
  update(() => removeExercise(ui.date, element.dataset.id), { label: 'Remove exercise' })
  toast('Exercise removed')
})
on('today:weight', () => openWeightLog({ date: ui.date }))
on('today:fast', () => openFasting())
on('today:copy', () => openCopyDay({ date: ui.date }))
on('today:report', () => openReport(ui.date))
on('today:shortcuts', () => openShortcuts())
on('today:template', element => openTemplateSave({ date: ui.date, meal: element.dataset.meal }))
on('today:diary', () => go('diary'))
on('today:plan', () => go('plan'))
on('today:score', () => goProgress('achievements'))
on('today:streak', () => goProgress('achievements'))
on('today:suggest', element => {
  const food = findFood(element.dataset.food)
  if (food) openPortion(food, { date: ui.date, meal: mealForNow() })
})
on('today:suggest-plate', element => {
  const food = findFood(element.dataset.food)
  if (food) openPortion(food, { date: ui.date, meal: mealForNow(), grams: Number(element.dataset.grams) || null })
})
on('today:burn-set', () => openBurnLog({ date: ui.date }))
on('today:history', () => {
  go('diary')
  // The diary loads on demand, so keep looking for its history card.
  let tries = 0
  const jump = () => {
    const card = document.querySelector('.kc-history-card')
    if (card) {
      card.scrollIntoView({ block: 'start' })
      card.classList.add('is-highlighted')
      window.setTimeout(() => card.classList.remove('is-highlighted'), 1200)
      return
    }
    if ((tries += 1) < 25) window.setTimeout(jump, 120)
  }
  window.setTimeout(jump, 120)
})
on('today:plan-log', () => {
  const profile = getProfile()
  const plan = suggestedPlate(profile, dayTotals(profile, getDay(ui.date)), mealForNow())
  if (!plan.items.length) {
    toast(plan.note, 'error')
    return
  }
  update(() => {
    for (const item of plan.items) addEntry(ui.date, mealForNow(), makeEntry(item.food, item.g))
  }, { label: 'Log suggested meal' })
  toast(`${fmt(plan.kcal)} kcal added to ${mealLabel(mealForNow())}`)
})
on('today:suggestion', () => {
  const plate = suggestedPlate(getProfile(), dayTotals(getProfile(), getDay(ui.date)), mealForNow())
  if (!plate.items.length) {
    toast(plate.note, 'error')
    return
  }
  toast(`Plate: ${fmt(plate.kcal)} kcal · P ${fmt(plate.p, 0)} g · C ${fmt(plate.c, 0)} g · F ${fmt(plate.f, 0)} g. Tap a line to log it.`)
})
on('today:steps-add', () => {
  openStepsLog({ date: ui.date })
})
on('today:step-settings', () => {
  openStepSettings()
})
on('today:steps-device', async () => {
  const result = await startDeviceSteps()
  if (!result?.available) {
    toast(result?.message || 'This device has no step counter sensor.', 'error')
    return
  }
  // The sensor counts steps since it started watching. A larger manual entry for
  // the day (from a watch or another phone) is kept rather than overwritten.
  const write = value => update(() => {
    const existing = Math.max(0, Number(getDay(ui.date).steps) || 0)
    setWellbeing('steps', Math.max(existing, Math.max(0, Math.round(value))), ui.date)
  }, { label: 'Device steps' })
  if (Number(result.steps) > 0) write(Number(result.steps))
  let lastSynced = Math.max(0, Number(result.steps) || 0)
  await watchDeviceSteps(steps => {
    if (!Number.isFinite(steps)) return
    // The sensor streams often; only persist meaningful changes to avoid constant writes.
    if (Math.abs(steps - lastSynced) < 10) return
    lastSynced = steps
    write(steps)
  })
  toast('Reading the device step counter')
})
on('today:steps-quick', () => {
  update(() => setWellbeing('steps', Math.max(0, (Number(getDay(ui.date).steps || 0) + 2500)), ui.date), { label: 'Add 2,500 steps' })
  refresh()
  toast('+2,500 steps')
})
on('today:mood', element => {
  update(() => setWellbeing('mood', Number(element.dataset.value), ui.date), { label: 'Mood check-in' })
})
on('today:energy', element => {
  update(() => setWellbeing('energy', Number(element.dataset.value), ui.date), { label: 'Energy check-in' })
})
on('today:hunger', element => {
  update(() => setWellbeing('hunger', Number(element.dataset.value), ui.date), { label: 'Hunger check-in' })
})
