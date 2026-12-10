import {
  foodList,
  findFood,
  getProfile,
  update,
  addFood,
  addEntry,
  addPlate,
  addRecipe,
  makeQuickEntry,
  makeEntry,
  findEntry,
  removeEntry,
  duplicateEntry,
  rememberSearch,
  usualPortion,
  customMeasures,
  saveMeasure,
  deleteMeasure,
  toggleFavorite,
  saveCustomFood,
  deleteCustomFood,
  recipeTotals,
  foodAllowed,
  allergenWarning,
  state,
  uid,
  MEALS,
  relativeDate,
} from './store.js'
import { barcodeDetectorAvailable, startCameraScan, scanImageFile } from './barcode.js'
import {
  nutrientsForFood,
  nutrientScore,
  foodDensity,
  MICRO_TARGETS,
  microTargetsFor,
  round,
} from './calc.js'
import { openModal, closeModal, toast, esc, fmt, icon, emptyState, confirmDialog } from './ui.js'
import { refresh, ui } from './runtime.js'
import { FILTERS, FOOD_CATEGORIES, ALLERGEN_TAGS } from '../data/foods.js'
import { parseRecipeText } from './recipe-import.js'
import { parseNutritionLabel } from './label.js'
import { NUTRITION_FILTERS, matchesNutritionFilter } from './food-filters.js'
import { measuresFor } from './measures.js'
import { yieldFor, cookedFromRaw } from './cooked.js'
import { plateTotals, plateItemKcal } from './plate.js'
import { searchFoods } from './food-search.js'
import { auditFoods, conflictIdSet, foodsByCode, barcodeConflicts } from './food-audit.js'

const CATEGORY_LOOK = {
  Breakfast: '🥣',
  'Bread & bakery': '🍞',
  'Dairy & eggs': '🥚',
  'Dals & legumes': '🫘',
  'Indian mains': '🍛',
  'Rice & grains': '🍚',
  Protein: '🍗',
  Vegetables: '🥦',
  Fruits: '🍎',
  'Nuts & seeds': '🥜',
  Sweets: '🍮',
  Drinks: '☕',
  'Fast food': '🍔',
  'Oils & sauces': '🫒',
}

function mealForNow() {
  const hour = new Date().getHours()
  if (hour < 11) return 'breakfast'
  if (hour < 16) return 'lunch'
  if (hour < 21) return 'dinner'
  return 'snacks'
}

function mealOptions(selected) {
  return MEALS.map(meal => `<option value="${meal.id}" ${meal.id === selected ? 'selected' : ''}>${meal.name}</option>`).join('')
}

function foodRow(food, profile) {
  const warning = allergenWarning(food, profile)
  const unit = food.tags?.includes('drink') ? 'ml' : 'g'
  const nutrients = nutrientsForFood(food, 100)
  return `<button type="button" class="kc-food-row" data-food="${esc(food.id)}">
    <span class="kc-food-avatar" aria-hidden="true">${CATEGORY_LOOK[food.cat] || '🍽️'}</span>
    <span class="kc-food-main"><b>${esc(food.name)}</b><small>${fmt(food.kcal)} kcal / 100 ${unit} · ${esc(food.serving?.label || `100 ${unit}`)} ${warning ? `· ⚠ ${esc(warning)}` : ''}</small></span>
    <span class="kc-food-macros"><i>P ${fmt(nutrients.p)}</i><i>C ${fmt(nutrients.c)}</i><i>F ${fmt(nutrients.f)}</i></span>
    <span class="kc-food-add">${icon('plus')}</span>
  </button>`
}

function sortFoods(foods, sort) {
  const list = [...foods]
  if (sort === 'protein') list.sort((a, b) => b.p - a.p)
  else if (sort === 'lowcal') list.sort((a, b) => a.kcal - b.kcal)
  else if (sort === 'kcal') list.sort((a, b) => b.kcal - a.kcal)
  else list.sort((a, b) => a.name.localeCompare(b.name))
  return list
}

export function openFoodPicker({ date = ui.date, meal = null, mode = 'log', planDate = null } = {}) {
  const profile = getProfile()
  let query = ''
  let filter = 'all'
  let nutritionFilter = 'all'
  let sort = 'relevance'
  const targetMeal = meal || mealForNow()
  const isPlan = mode === 'plan'
  const body = `<div class="kc-picker">
    <div class="kc-picker__search">
      <label class="kc-search">${icon('search')}<input id="picker-search" type="search" placeholder="Search ${foodList().length} foods, dishes or codes" autocomplete="off" data-autofocus aria-label="Search foods"></label>
      <button class="kc-icon-btn" type="button" id="picker-voice" aria-label="Search by voice" title="Search by voice">${icon('mic')}</button>
      <button class="kc-icon-btn" type="button" id="picker-code" aria-label="Look up a barcode" title="Look up a barcode">${icon('barcode')}</button>
      <button class="kc-icon-btn" type="button" id="picker-label" aria-label="Read a nutrition label" title="Read a nutrition label">${icon('book')}</button>
      <button class="kc-icon-btn" type="button" id="picker-myfoods" aria-label="My foods" title="My foods">${icon('utensils')}</button>
    </div>
    <div class="kc-chips kc-chips--scroll" id="picker-filters">
      ${FILTERS.map(item => `<button type="button" class="kc-chip ${item.id === 'all' ? 'is-active' : ''}" data-filter="${item.id}">${esc(item.label)}</button>`).join('')}
    </div>
    <div class="kc-chips kc-chips--scroll" id="picker-nutrition">
      <button type="button" class="kc-chip ${nutritionFilter === 'all' ? 'is-active' : ''}" data-nutrition="all">Nutrition</button>
      ${NUTRITION_FILTERS.map(item => `<button type="button" class="kc-chip ${item.id === nutritionFilter ? 'is-active' : ''}" data-nutrition="${item.id}">${esc(item.label)}</button>`).join('')}
    </div>
    <div class="kc-picker__meta"><span id="picker-count">${foodList().length} foods</span><label class="kc-sort">${icon('sort')}<select id="picker-sort" aria-label="Sort foods"><option value="relevance">Suggested</option><option value="protein">Highest protein</option><option value="lowcal">Lowest calories</option><option value="kcal">Highest calories</option></select></label></div>
    <div id="picker-history" class="kc-history"></div>
    <div id="picker-results" class="kc-food-list" aria-live="polite"></div>
  </div>`
  const footer = `<button type="button" class="kc-btn kc-btn--ghost" id="picker-custom">${icon('plus')} Custom food</button>${isPlan ? '' : `<button type="button" class="kc-btn kc-btn--ghost" id="picker-plate">${icon('utensils')} Build a plate</button>`}<button type="button" class="kc-btn kc-btn--ghost" id="picker-quick">Quick kcal</button>`
  openModal({
    title: isPlan ? 'Add to your plan' : 'Add food',
    eyebrow: isPlan ? `MEAL PLAN · ${relativeDate(planDate || date)}` : relativeDate(date),
    subtitle: isPlan ? 'Build the meal now; log it whenever you are ready.' : 'Search offline. Everything stays on this device.',
    body,
    footer,
    size: 'lg',
    onMount(modal) {
      const input = modal.querySelector('#picker-search')
      const results = modal.querySelector('#picker-results')
      const count = modal.querySelector('#picker-count')
      const history = modal.querySelector('#picker-history')
      const profileNow = getProfile()

      const renderHistory = () => {
        const searches = getProfile().searches || []
        if (!searches.length || query) { history.innerHTML = ''; return }
        history.innerHTML = `<span class="kc-history__label">${icon('clock')} Recent searches</span>${searches.map(item => `<button type="button" class="kc-chip" data-history="${esc(item)}">${esc(item)}</button>`).join('')}`
        history.querySelectorAll('[data-history]').forEach(button => button.addEventListener('click', () => {
          input.value = button.dataset.history
          query = input.value
          render()
        }))
      }

      const render = () => {
        const queryText = input.value.trim()
        query = queryText.toLowerCase()
        let pool = foodList().filter(food => foodAllowed(food, profileNow))
        if (filter === 'favorites') {
          pool = profileNow.favorites.map(id => findFood(id)).filter(Boolean).filter(food => foodAllowed(food, profileNow))
        } else if (filter === 'recent') {
          pool = profileNow.recents.map(id => findFood(id)).filter(Boolean).filter(food => foodAllowed(food, profileNow))
        } else if (filter !== 'all') {
          pool = pool.filter(food => food.tags.includes(filter))
        }
        pool = pool.filter(food => matchesNutritionFilter(food, nutritionFilter))
        if (query) pool = searchFoods(pool, query)
        pool = sortFoods(pool, sort)
        count.textContent = `${pool.length} food${pool.length === 1 ? '' : 's'}${filter !== 'all' ? ` · ${FILTERS.find(item => item.id === filter)?.label || ''}` : ''}`
        results.innerHTML = pool.length
          ? pool.slice(0, 80).map(food => foodRow(food, profileNow)).join('')
          : emptyState('search', 'No matches', queryText ? `Add “${esc(queryText)}” with per-100 g nutrition, or try a simpler name.` : 'Try a simpler name, another filter, or create a custom food.', `<button type="button" class="kc-btn kc-btn--soft" id="empty-custom">${queryText ? `Create “${esc(queryText)}”` : 'Create a custom food'}</button>`)
        if (!pool.length) results.querySelector('#empty-custom')?.addEventListener('click', () => openCustomFood({ date, meal: targetMeal, name: queryText }))
        renderHistory()
      }

      input.addEventListener('input', render)
      modal.querySelector('#picker-sort').addEventListener('change', event => { sort = event.target.value; render() })
      modal.querySelector('#picker-filters').addEventListener('click', event => {
        const button = event.target.closest('[data-filter]')
        if (!button) return
        filter = button.dataset.filter
        modal.querySelectorAll('[data-filter]').forEach(item => item.classList.toggle('is-active', item === button))
        render()
      })
      modal.querySelector('#picker-nutrition')?.addEventListener('click', event => {
        const button = event.target.closest('[data-nutrition]')
        if (!button) return
        nutritionFilter = button.dataset.nutrition
        modal.querySelectorAll('[data-nutrition]').forEach(item => item.classList.toggle('is-active', item === button))
        render()
      })
      results.addEventListener('click', event => {
        const row = event.target.closest('[data-food]')
        if (!row) return
        const food = findFood(row.dataset.food)
        if (!food) return
        if (query) rememberSearch(query)
        if (isPlan) openPlanPortion(food, planDate || date, targetMeal)
        else openPortion(food, { date, meal: targetMeal })
      })
      modal.querySelector('#picker-custom').addEventListener('click', () => openCustomFood({ date, meal: targetMeal }))
      modal.querySelector('#picker-quick').addEventListener('click', () => openQuickAdd({ date, meal: targetMeal }))
      modal.querySelector('#picker-plate')?.addEventListener('click', () => {
        closeModal()
        openPlateBuilder({ date, meal: targetMeal })
      })
      modal.querySelector('#picker-code').addEventListener('click', () => openCodeLookup({ date, meal: targetMeal, mode, planDate }))
      modal.querySelector('#picker-label').addEventListener('click', () => openLabelScanner({ date, meal: targetMeal }))
      modal.querySelector('#picker-myfoods').addEventListener('click', () => { closeModal(); openMyFoods() })
      modal.querySelector('#picker-voice').addEventListener('click', () => {
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (!Recognition) { toast('Voice search is not available on this device.', 'error'); return }
        try {
          const recognition = new Recognition()
          recognition.lang = 'en-IN'
          recognition.interimResults = false
          recognition.maxAlternatives = 1
          recognition.onresult = event => {
            const transcript = event.results[0][0].transcript
            input.value = transcript
            render()
            toast(`Searching for “${transcript}”`)
          }
          recognition.onerror = () => toast('Voice search could not start. Check the microphone permission.', 'error')
          recognition.start()
          toast('Listening…')
        } catch {
          toast('Voice search is not available on this device.', 'error')
        }
      })
      render()
    },
  })
}

export function openCodeLookup({ date = ui.date, meal = null, mode = 'log', planDate = null, autoStart = false } = {}) {
  const targetMeal = meal || mealForNow()
  const canScan = barcodeDetectorAvailable()
  const body = `<div class="kc-code">
    <div class="kc-scan">
      <video id="scan-video" playsinline muted aria-label="Camera preview for barcode scanning"></video>
      <div class="kc-scan__idle" id="scan-idle">${icon('barcode')}<b>Scan a barcode</b><small>${canScan ? 'Point the rear camera at the barcode. Decoding happens on this device.' : 'This browser cannot decode barcodes. Type the number below instead.'}</small></div>
      <div class="kc-scan__reticle" id="scan-reticle" hidden><span></span></div>
    </div>
    <div class="kc-scan-actions">
      ${canScan ? `<button type="button" class="kc-btn kc-btn--soft kc-btn--sm" id="scan-start">${icon('barcode')} Start camera</button><label class="kc-btn kc-btn--ghost kc-btn--sm kc-upload-btn">${icon('upload')} Scan a photo<input id="scan-file" type="file" accept="image/*" hidden></label>` : ''}
      <span class="kc-scan-status" id="scan-status" role="status"></span>
    </div>
    <form id="code-form" class="kc-form">
      <label class="kc-field"><span>Barcode number</span><input id="code-input" type="text" inputmode="numeric" autocomplete="off" placeholder="e.g. 8901058001011"></label>
      <p class="kc-note">${icon('info')} Packaged foods in this database carry a 13-digit demo code. Scanning and lookup work offline; no product service is contacted.</p>
      <div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--soft" id="code-create" hidden>${icon('plus')} Create a food for this code</button><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('search')} Find food</button></div>
    </form>
    <div id="code-matches" class="kc-scan-matches" aria-live="polite"></div>
  </div>`
  openModal({
    title: 'Scan or enter a barcode',
    eyebrow: 'ON-DEVICE SCAN',
    subtitle: 'Camera decoding stays on this device.',
    size: 'sm',
    body,
    onMount(modal) {
      const input = modal.querySelector('#code-input')
      const video = modal.querySelector('#scan-video')
      const idle = modal.querySelector('#scan-idle')
      const reticle = modal.querySelector('#scan-reticle')
      const status = modal.querySelector('#scan-status')
      const backdrop = modal.closest('.kc-modal-backdrop')
      let stopCamera = null
      const observer = new MutationObserver(() => {
        if (document.body.contains(backdrop)) return
        observer.disconnect()
        stopCamera?.()
        stopCamera = null
      })
      observer.observe(document.body, { childList: true })

      const finish = value => {
        const clean = String(value || '').replace(/\\s/g, '')
        if (!clean) return
        input.value = clean
        const matches = foodsByCode(clean, foodList())
        const matchesRoot = modal.querySelector('#code-matches')
        if (matchesRoot) matchesRoot.innerHTML = ''
        if (!matches.length) {
          status.textContent = `No match for ${clean}. Create it from its label, or add it by hand.`
          status.classList.add('is-warn')
          const create = modal.querySelector('#code-create')
          create.dataset.code = clean
          create.hidden = false
          return
        }
        const create = modal.querySelector('#code-create')
        create.hidden = true
        status.classList.remove('is-warn')
        if (matches.length === 1) {
          const food = matches[0]
          if (mode === 'plan') openPlanPortion(food, planDate || date, targetMeal)
          else openPortion(food, { date, meal: targetMeal })
          return
        }
        status.textContent = `${matches.length} foods use ${clean}. Choose the one to log.`
        if (matchesRoot) {
          matchesRoot.innerHTML = matches.map(food => `<button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" data-code-food="${esc(food.id)}">${esc(food.name)}</button>`).join(' ')
          matchesRoot.querySelectorAll('[data-code-food]').forEach(button => button.addEventListener('click', () => {
            const food = findFood(button.dataset.codeFood)
            if (!food) return
            if (mode === 'plan') openPlanPortion(food, planDate || date, targetMeal)
            else openPortion(food, { date, meal: targetMeal })
          }))
        }
      }

      modal.querySelector('#code-form').addEventListener('submit', event => {
        event.preventDefault()
        finish(input.value)
      })

      modal.querySelector('#code-create').addEventListener('click', element => {
        const code = element.currentTarget.dataset.code || input.value.replace(/\s/g, '')
        if (!code) return
        closeModal()
        openCustomFood({ date, meal: targetMeal, prefill: { code } })
      })

      modal.querySelector('#scan-start')?.addEventListener('click', async () => {
        status.classList.remove('is-warn')
        status.textContent = 'Starting camera…'
        try {
          stopCamera = await startCameraScan(video, value => {
            finish(value)
            toast(`Scanned ${value}`)
          })
          idle.hidden = true
          reticle.hidden = false
          status.textContent = 'Scanning… hold the barcode inside the frame.'
        } catch (error) {
          idle.hidden = false
          reticle.hidden = true
          status.classList.add('is-warn')
          status.textContent = error?.message === 'unsupported'
            ? 'Camera scanning is not supported here. Type the number instead.'
            : 'No camera or camera permission refused. Type the number instead.'
        }
      })

      if (autoStart && canScan) window.setTimeout(() => modal.querySelector('#scan-start')?.click(), 100)

      modal.querySelector('#scan-file')?.addEventListener('change', async event => {
        const file = event.target.files?.[0]
        if (!file) return
        status.classList.remove('is-warn')
        status.textContent = 'Reading photo…'
        try {
          const value = await scanImageFile(file)
          if (value) {
            finish(value)
            toast(`Scanned ${value}`)
          } else {
            status.classList.add('is-warn')
            status.textContent = 'No barcode found in that photo.'
          }
        } catch {
          status.classList.add('is-warn')
          status.textContent = 'That photo could not be read.'
        }
      })
    },
  })
}

/**
 * Read a nutrition label typed or pasted from the pack. The parser converts
 * per-serving values to the per-100 base the food database uses, fills energy
 * from the macros when the label has no calorie line, and hands the result to
 * the custom-food form so it can be logged like any other food.
 */
export function openLabelScanner({ date = ui.date, meal = null } = {}) {
  const targetMeal = meal || mealForNow()
  let parsed = null
  const body = `<form id="label-form" class="kc-form">
    <div class="kc-field"><label for="label-name">Food name</label><input id="label-name" type="text" placeholder="e.g. Protein bar" maxlength="80" data-autofocus></div>
    <div class="kc-field"><label for="label-text">Nutrition label text</label><textarea id="label-text" rows="6" placeholder="Energy 450 kcal&#10;Protein 9 g&#10;Carbohydrate 60 g&#10;Total fat 20 g&#10;Fibre 5 g&#10;Sugars 12 g&#10;Sodium 400 mg"></textarea></div>
    <div class="kc-field"><label for="label-serving">Serving size (g or ml, optional)</label><input id="label-serving" type="number" min="1" step="1" placeholder="e.g. 30"></div>
    <p class="kc-note">${icon('info')} Type or paste the numbers from the pack. Per-serving labels are converted to per 100 g/ml; kJ is converted to kcal. Nothing leaves the device.</p>
    <div class="kc-form-actions"><button class="kc-btn kc-btn--soft" type="submit">${icon('book')} Read the label</button></div>
    <div id="label-result"></div>
  </form>`

  openModal({
    title: 'Read a nutrition label',
    eyebrow: 'ON-DEVICE CALCULATION',
    subtitle: 'Turns a label into a food you can log.',
    size: 'md',
    body,
    footer: `<button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button type="button" class="kc-btn" id="label-create" disabled>${icon('plus')} Create food</button>`,
    onMount(modal) {
      const form = modal.querySelector('#label-form')
      const text = modal.querySelector('#label-text')
      const serving = modal.querySelector('#label-serving')
      const nameInput = modal.querySelector('#label-name')
      const result = modal.querySelector('#label-result')
      const create = modal.querySelector('#label-create')

      const row = (label, value, unit) => `<div><span>${label}</span><b>${fmt(value)} ${unit}</b></div>`

      const render = () => {
        if (!parsed) { result.innerHTML = ''; create.disabled = true; return }
        if (!parsed.per100) {
          result.innerHTML = `<div class="kc-label-result"><p class="kc-warning">${icon('info')} ${esc(parsed.warnings[0] || 'Enter the serving size so the values can be converted.')}</p></div>`
          create.disabled = true
          return
        }
        const p = parsed.per100
        const perServing = parsed.perServing
        const perPack = parsed.servingsPerPack && perServing
          ? Object.fromEntries(Object.entries(perServing).map(([key, value]) => [key, typeof value === 'number' ? value * parsed.servingsPerPack : value]))
          : null
        result.innerHTML = `<div class="kc-label-result">
          <p class="kc-form-label">Per 100 g / 100 ml</p>
          <div class="kc-plan-preview">${row('Calories', p.kcal, 'kcal')}${row('Protein', p.p, 'g')}${row('Carbs', p.c, 'g')}${row('Fat', p.f, 'g')}${row('Fibre', p.fib, 'g')}${row('Sugar', p.sug, 'g')}${row('Sodium', p.na, 'mg')}</div>
          ${perServing ? `<p class="kc-form-label">Per serving${parsed.servingGrams ? ` (${fmt(parsed.servingGrams)} g)` : ''}</p><div class="kc-plan-preview">${row('Calories', perServing.kcal, 'kcal')}${row('Protein', perServing.p, 'g')}${row('Carbs', perServing.c, 'g')}${row('Fat', perServing.f, 'g')}</div>` : ''}
          ${perPack ? `<p class="kc-form-label">Per pack (${fmt(parsed.servingsPerPack)} servings)</p><div class="kc-plan-preview">${row('Calories', perPack.kcal, 'kcal')}${row('Protein', perPack.p, 'g')}${row('Carbs', perPack.c, 'g')}${row('Fat', perPack.f, 'g')}</div>` : ''}
          ${parsed.drainedWeightGrams ? `<p class="kc-note">${icon('info')} Drained weight ${fmt(parsed.drainedWeightGrams)} g. Values above are per 100 g of the food as written.</p>` : ''}
          ${parsed.missing.length ? `<p class="kc-note">Not found on the label: ${parsed.missing.map(key => ({ kcal: 'calories', p: 'protein', c: 'carbs', f: 'fat', fib: 'fibre', sug: 'sugar', na: 'sodium' })[key]).join(', ')}. They stay at zero.</p>` : ''}
          ${parsed.warnings.map(warning => `<p class="kc-note">${icon('info')} ${esc(warning)}</p>`).join('')}
        </div>`
        create.disabled = false
      }

      form.addEventListener('submit', event => {
        event.preventDefault()
        if (!text.value.trim()) { toast('Paste the label text first.', 'error'); return }
        parsed = parseNutritionLabel(text.value, { servingGrams: Number(serving.value) || null })
        render()
      })

      serving.addEventListener('input', () => {
        if (!text.value.trim() || !parsed) return
        parsed = parseNutritionLabel(text.value, { servingGrams: Number(serving.value) || null })
        render()
      })

      create.addEventListener('click', () => {
        if (!parsed?.per100) { toast('Read the label first.', 'error'); return }
        const food = { ...parsed.per100, name: nameInput.value.trim() || 'Label food', micros: {} }
        closeModal()
        openCustomFood({ date, meal: targetMeal, prefill: food, name: food.name })
      })
    },
  })
}

/**
 * Manage the foods this person created: edit one, delete a duplicate, or see
 * which barcodes are shared. Built-in foods are read-only here.
 */
export function openMyFoods() {
  const body = `<div class="kc-myfoods">
    <div class="kc-field"><label for="myfoods-search">Search your foods</label><input id="myfoods-search" type="search" placeholder="Name, barcode or tag" autocomplete="off" data-autofocus aria-label="Search custom foods"></div>
    <p class="kc-meta" id="myfoods-summary"></p>
    <div id="myfoods-list" class="kc-myfoods-list" aria-live="polite"></div>
  </div>`

  openModal({
    title: 'My foods',
    eyebrow: 'YOUR FOOD DATABASE',
    subtitle: 'Custom foods and the barcodes they carry.',
    size: 'lg',
    body,
    footer: `<button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Close</button><button type="button" class="kc-btn kc-btn--ghost" id="myfoods-label">${icon('book')} Read a label</button><button type="button" class="kc-btn" id="myfoods-new">${icon('plus')} New food</button>`,
    onMount(modal) {
      const input = modal.querySelector('#myfoods-search')
      const list = modal.querySelector('#myfoods-list')
      const summary = modal.querySelector('#myfoods-summary')

      const render = () => {
        const customs = state.customFoods || []
        const audit = auditFoods(foodList())
        const conflicts = conflictIdSet(audit.conflicts)
        const matches = searchFoods(customs, input.value).slice().sort((left, right) => left.name.localeCompare(right.name))
        const withCode = customs.filter(food => String(food.code || '').trim()).length
        summary.textContent = `${customs.length} custom food${customs.length === 1 ? '' : 's'} · ${withCode} with a barcode · ${audit.conflicts.length} shared code${audit.conflicts.length === 1 ? '' : 's'}`
        list.innerHTML = `${audit.conflicts.length ? `<p class="kc-warning">${icon('info')} ${audit.conflicts.length} barcode${audit.conflicts.length === 1 ? ' is' : 's are'} used by more than one food: ${audit.conflicts.map(conflict => `${esc(conflict.code)} (${conflict.foods.map(food => esc(food.name)).join(', ')})`).join('; ')}. A scan will open the first match, so give each food its own code.</p>` : ''}${matches.length ? matches.map(food => {
          const unit = food.tags?.includes('drink') ? 'ml' : 'g'
          const shared = conflicts.has(food.id)
          return `<div class="kc-myfoods-row"><div class="kc-myfoods-row__main"><b>${esc(food.name)}</b><small>${fmt(food.kcal)} kcal / 100 ${unit} · ${esc(food.serving?.label || `100 ${unit}`)} · ${food.code ? `code ${esc(food.code)}` : 'no barcode'}${shared ? ' · shared code' : ''}</small></div><div class="kc-inline-actions"><button type="button" class="kc-btn kc-btn--ghost kc-btn--xs" data-edit="${esc(food.id)}">Edit</button><button type="button" class="kc-btn kc-btn--danger kc-btn--soft kc-btn--xs" data-del="${esc(food.id)}">Delete</button></div></div>`
        }).join('') : '<p class="kc-muted">No custom food matches. Foods you create or read from a label appear here.</p>'}`

        list.querySelectorAll('[data-edit]').forEach(button => button.addEventListener('click', () => {
          const food = state.customFoods.find(item => item.id === button.dataset.edit)
          if (!food) return
          closeModal()
          openCustomFood({ food, logAfterSave: false })
        }))
        list.querySelectorAll('[data-del]').forEach(button => button.addEventListener('click', async () => {
          const food = state.customFoods.find(item => item.id === button.dataset.del)
          if (!food) return
          const ok = await confirmDialog({ title: 'Delete this food?', message: `${food.name} will disappear from search. Past diary entries keep their recorded nutrition.`, confirmLabel: 'Delete', danger: true })
          if (!ok) return
          update(() => deleteCustomFood(food.id), { label: 'Delete custom food' })
          toast('Custom food deleted')
          render()
        }))
      }

      input.addEventListener('input', render)
      modal.querySelector('#myfoods-label').addEventListener('click', () => { closeModal(); openLabelScanner({}) })
      modal.querySelector('#myfoods-new').addEventListener('click', () => { closeModal(); openCustomFood({}) })
      render()
    },
  })
}

/**
 * One place for every way this app can identify or calculate a food: camera
 * barcode, barcode photo, nutrition label, typed code and search.
 */
export function openScanHub({ date = ui.date, meal = null } = {}) {
  const targetMeal = meal || mealForNow()
  const canScan = barcodeDetectorAvailable()
  const options = [
    { id: 'camera', icon: 'barcode', title: 'Scan a barcode', note: canScan ? 'Point the rear camera at the pack. Decoding stays on this device.' : 'Camera decoding is not available in this browser.' },
    { id: 'photo', icon: 'upload', title: 'Barcode from a photo', note: canScan ? 'Use a photo or screenshot of the pack, including from the gallery.' : 'Photo barcode reading is not available in this browser.' },
    { id: 'label', icon: 'book', title: 'Read a nutrition label', note: 'Type or paste the pack label; it is converted to calories and macros per 100 g.' },
    { id: 'code', icon: 'search', title: 'Type a barcode number', note: 'Works without a camera, for any 8–13 digit code.' },
    { id: 'search', icon: 'utensils', title: 'Search 359 foods', note: 'Search by name, dish or grocery, then log the exact grams.' },
  ]
  const body = `<div class="kc-scan-hub">${options.map(option => `<button type="button" class="kc-scan-hub__row" data-scan="${option.id}"><span class="kc-scan-hub__icon">${icon(option.icon)}</span><span><b>${option.title}</b><small>${option.note}</small></span>${icon('chevron')}</button>`).join('')}</div>
    <p class="kc-note">${icon('info')} Every method runs on this device. A label is read as text, so no language pack or upload is needed.</p>`

  openModal({
    title: 'Add food',
    eyebrow: 'SCAN & CALCULATE',
    subtitle: relativeDate(date),
    size: 'sm',
    body,
    onMount(modal) {
      const go = id => {
        closeModal()
        if (id === 'label') openLabelScanner({ date, meal: targetMeal })
        else if (id === 'search') openFoodPicker({ date, meal: targetMeal })
        else openCodeLookup({ date, meal: targetMeal, autoStart: id === 'camera' })
      }
      modal.querySelectorAll('[data-scan]').forEach(button => button.addEventListener('click', () => go(button.dataset.scan)))
    },
  })
}

function microRows(food, grams) {
  const nutrients = nutrientsForFood(food, grams)
  return microTargetsFor(getProfile()).map(micro => {
    const value = nutrients.micros[micro.key] || 0
    return `<div class="kc-micro"><span>${esc(micro.label)}</span><b>${fmt(value, value < 10 ? 1 : 0)} ${micro.unit}</b><i style="width:${Math.min(100, value / micro.target * 100)}%"></i></div>`
  }).join('')
}

/**
 * Log several foods in one action: search, add, set each food's grams and see
 * the plate's totals before saving. Each food is written as its own diary row.
 */
export function openPlateBuilder({ date = ui.date, meal = null } = {}) {
  const targetMeal = meal || mealForNow()
  const items = []
  const body = `<div class="kc-plate">
    <div class="kc-field"><label for="plate-search">Add foods to the plate</label><input id="plate-search" type="search" placeholder="Search ${foodList().length} foods" autocomplete="off" data-autofocus aria-label="Search foods for the plate"></div>
    <div id="plate-results" class="kc-plate-results" aria-live="polite"></div>
    <div id="plate-items" class="kc-plate-items"></div>
    <div class="kc-plan-preview" id="plate-totals"></div>
    <div class="kc-field"><label for="plate-meal">Meal</label><select id="plate-meal">${mealOptions(targetMeal)}</select></div>
    <p class="kc-note">${icon('info')} Every food keeps its own grams, so the diary rows and the plate totals agree.</p>
  </div>`

  openModal({
    title: 'Build a plate',
    eyebrow: 'LOG SEVERAL FOODS',
    subtitle: relativeDate(date),
    size: 'md',
    body,
    footer: `<button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button type="button" class="kc-btn" id="plate-save" disabled>${icon('plus')} Add to diary</button>`,
    onMount(modal) {
      const input = modal.querySelector('#plate-search')
      const results = modal.querySelector('#plate-results')
      const itemsRoot = modal.querySelector('#plate-items')
      const totalsRoot = modal.querySelector('#plate-totals')
      const save = modal.querySelector('#plate-save')

      const renderResults = () => {
        const tokens = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
        if (!tokens.length) {
          results.innerHTML = '<p class="kc-muted">Search a food, then set its grams. A plate can hold as many foods as the meal did.</p>'
          return
        }
        const pool = searchFoods(foodList().filter(food => foodAllowed(food, getProfile())), input.value).slice(0, 8)
        results.innerHTML = pool.length
          ? pool.map(food => `<button type="button" class="kc-plate-result" data-add="${esc(food.id)}"><span>${esc(food.name)}</span><small>${fmt(food.kcal)} kcal / 100 · P ${fmt(food.p, 1)}</small></button>`).join('')
          : '<p class="kc-muted">No match. Try a simpler name.</p>'
      }

      const renderItems = () => {
        itemsRoot.innerHTML = items.length ? items.map((item, index) => {
          const food = findFood(item.foodId)
          if (!food) return ''
          return `<div class="kc-plate-item"><span><b>${esc(food.name)}</b><small>${fmt(plateItemKcal(food, item.grams))} kcal</small></span><input type="number" min="1" step="5" value="${item.grams}" data-grams="${index}" aria-label="${esc(food.name)} grams"><button type="button" class="kc-icon-btn kc-icon-btn--tiny" data-remove="${index}" aria-label="Remove ${esc(food.name)}">${icon('close')}</button></div>`
        }).join('') : '<p class="kc-muted">No foods on the plate yet.</p>'
      }

      const updateTotals = () => {
        const totals = plateTotals(items, findFood)
        totalsRoot.innerHTML = `<div><span>Plate</span><b>${fmt(totals.kcal)} kcal</b><small>${fmt(totals.grams)} g</small></div><div><span>Protein</span><b>${fmt(totals.p, 1)} g</b></div><div><span>Carbs</span><b>${fmt(totals.c, 1)} g</b></div><div><span>Fat</span><b>${fmt(totals.f, 1)} g</b></div>`
        save.disabled = !items.length
      }

      const renderAll = () => { renderResults(); renderItems(); updateTotals() }

      input.addEventListener('input', renderResults)

      results.addEventListener('click', event => {
        const button = event.target.closest('[data-add]')
        if (!button) return
        const food = findFood(button.dataset.add)
        if (!food) return
        const portion = usualPortion(food.id) || Math.max(1, Math.round(food.serving?.g || 100))
        const existing = items.find(item => item.foodId === food.id)
        if (existing) existing.grams += portion
        else items.push({ foodId: food.id, grams: portion })
        input.value = ''
        renderAll()
        input.focus()
      })

      itemsRoot.addEventListener('click', event => {
        const button = event.target.closest('[data-remove]')
        if (!button) return
        items.splice(Number(button.dataset.remove), 1)
        renderAll()
      })

      itemsRoot.addEventListener('input', event => {
        const field = event.target.closest('[data-grams]')
        if (!field) return
        const item = items[Number(field.dataset.grams)]
        if (!item) return
        item.grams = Math.max(1, Number(field.value) || 1)
        const food = findFood(item.foodId)
        const label = field.closest('.kc-plate-item')?.querySelector('small')
        if (food && label) label.textContent = `${fmt(plateItemKcal(food, item.grams))} kcal`
        updateTotals()
      })

      save.addEventListener('click', () => {
        if (!items.length) return
        const selectedMeal = modal.querySelector('#plate-meal').value
        let added = 0
        update(() => { added = addPlate(date, selectedMeal, items) }, { label: 'Log a plate' })
        closeModal(); refresh()
        toast(added ? `${added} food${added === 1 ? '' : 's'} added to ${selectedMeal}` : 'Nothing to add', added ? 'ok' : 'error')
      })

      renderAll()
    },
  })
}

export function openPortion(food, { date = ui.date, meal = null, entry = null, grams = null, onDone = null } = {}) {
  const profile = getProfile()
  const editing = Boolean(entry)
  const targetMeal = meal || entry?.meal || mealForNow()
  const isLiquid = food.tags?.includes('drink')
  const unit = isLiquid ? 'ml' : 'g'
  const servingGrams = food.serving?.g || 100
  const usualGrams = editing ? 0 : usualPortion(food.id)
  const amount = Math.max(1, Math.round(Number(grams) > 0 ? Number(grams) : editing ? entry.grams : usualGrams || servingGrams))
  const showUsual = usualGrams > 0 && ![50, 100, 150, 200, servingGrams].includes(usualGrams)
  const yieldInfo = yieldFor(food.id)
  const ownMeasures = customMeasures(food.id)
  const warning = allergenWarning(food, profile)

  const body = `<div class="kc-portion">
    <div class="kc-portion__hero">
      <div class="kc-portion__badge" aria-hidden="true">${CATEGORY_LOOK[food.cat] || '🍽️'}</div>
      <div class="kc-portion__meta"><span>${esc(food.cat)}</span><b>${fmt(food.kcal)} kcal per 100 ${isLiquid ? 'ml' : 'g'}</b><small>${esc(food.cat)} · score ${nutrientScore(food)}/100 · ${foodDensity(food)}</small></div>
      <button type="button" class="kc-icon-btn" id="portion-fav" aria-pressed="${profile.favorites.includes(food.id)}" aria-label="Favourite ${esc(food.name)}">${icon('star')}</button>
    </div>
    ${warning ? `<p class="kc-warning">${icon('info')} Contains ${esc(warning)} — matches a profile allergen.</p>` : ''}
    <div class="kc-portion__nutrition" id="portion-nutrition"></div>
    <div class="kc-portion__controls">
      <div class="kc-field"><label for="portion-meal">Meal</label><select id="portion-meal">${mealOptions(targetMeal)}</select></div>
      <div class="kc-field"><label for="portion-date">Date</label><input id="portion-date" type="date" value="${date}"></div>
      <div class="kc-field"><label for="portion-amount">Amount (${unit})</label><input id="portion-amount" type="number" min="1" step="1" inputmode="numeric" value="${amount}" data-autofocus></div>
    </div>
    <div class="kc-presets"><span>Quick amount</span>${[50, 100, 150, 200].map(value => `<button type="button" data-grams="${value}">${value} ${unit}</button>`).join('')}${servingGrams !== 100 ? `<button type="button" data-grams="${servingGrams}">${fmt(servingGrams)} ${unit} · reference</button>` : ''}${showUsual ? `<button type="button" data-grams="${usualGrams}">${fmt(usualGrams)} ${unit} · last time</button>` : ''}</div>
    ${usualGrams > 0 && !(Number(grams) > 0) ? `<p class="kc-meta">Pre-filled with the ${fmt(usualGrams)} ${unit} you logged last time.</p>` : ''}
    ${yieldInfo ? `<details class="kc-cooked"><summary>${icon('utensils')} Weighing it as ${esc(yieldInfo.raw)}?</summary><div class="kc-field"><label for="portion-raw">${esc(yieldInfo.raw)} weight (g)</label><input id="portion-raw" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g. 60"></div><p class="kc-meta" id="portion-raw-note">1 g ${esc(yieldInfo.raw)} ≈ ${fmt(yieldInfo.factor, 1)} g cooked. Cooking changes weight, not the nutrition per 100 g.</p></details>` : ''}
    <div class="kc-measures"><span>Household measure</span>${ownMeasures.map(item => `<button type="button" data-measure="${item.grams}">1 ${esc(item.name)} <small>≈ ${item.grams} ${unit}</small></button>`).join('')}${measuresFor(food).filter(item => item.id !== 'serving').map(item => `<button type="button" data-measure="${item.grams}">1 ${item.name} <small>≈ ${item.grams} ${unit}</small></button>`).join('') || (ownMeasures.length ? '' : `<small>Use the reference portion above for this food.</small>`)}</div>
    <details class="kc-measures-editor"><summary>Your measures${ownMeasures.length ? ` · ${ownMeasures.length}` : ''}</summary><div class="kc-measure-list">${ownMeasures.map(item => `<div><span>1 ${esc(item.name)} <small>≈ ${fmt(item.grams)} ${unit}</small></span><button type="button" class="kc-icon-btn kc-icon-btn--tiny" data-remove-measure="${esc(item.id)}" aria-label="Remove ${esc(item.name)}">${icon('close')}</button></div>`).join('') || '<p class="kc-muted">No measures yet. Add the size of your katori, bowl or scoop once and reuse it.</p>'}</div><form id="measure-form" class="kc-measure-form"><input id="measure-name" maxlength="24" placeholder="katori" aria-label="Measure name"><input id="measure-grams" type="number" min="1" step="1" inputmode="numeric" placeholder="grams" aria-label="Grams per measure"><button type="submit" class="kc-btn kc-btn--soft kc-btn--sm">Save</button></form><p class="kc-meta">Your measures appear first in the household list for this food. Up to four, kept on this device.</p></details>
    <div class="kc-portion__detail"><div><span>Per 100 ${unit}</span><b>${fmt(food.kcal)} kcal</b></div><div><span>Protein</span><b>${fmt(food.p, 1)} g</b></div><div><span>Carbs</span><b>${fmt(food.c, 1)} g</b></div><div><span>Fat</span><b>${fmt(food.f, 1)} g</b></div></div>
    <div class="kc-micro-grid" id="portion-micro">${microRows(food, amount)}</div>
    <p class="kc-note">Values are estimates per ${isLiquid ? '100 ml' : '100 g'}. Portion nutrition scales with your amount.</p>
  </div>`

  const footer = `${editing ? `<button type="button" class="kc-btn kc-btn--danger kc-btn--soft" id="portion-delete">${icon('trash')} Delete</button><button type="button" class="kc-btn kc-btn--ghost" id="portion-copy">${icon('copy')} Duplicate</button>` : `<span class="kc-foot-note">Reference: ${esc(food.serving?.label || `100 ${isLiquid ? 'ml' : 'g'}`)}</span><button type="button" class="kc-btn kc-btn--soft" id="portion-again">${icon('plus')} Add & pick next</button>`}<button type="button" class="kc-btn" id="portion-save">${icon(editing ? 'check' : 'plus')} ${editing ? 'Save changes' : 'Add to diary'}</button>`

  openModal({
    title: food.name,
    eyebrow: editing ? 'EDIT ENTRY' : 'PORTION',
    subtitle: `${fmt(food.kcal)} kcal per 100 ${unit} · reference ${fmt(servingGrams)} ${unit}`,
    body,
    footer,
    size: 'md',
    onMount(modal) {
      const amountInput = modal.querySelector('#portion-amount')
      const nutrition = modal.querySelector('#portion-nutrition')
      const microRoot = modal.querySelector('#portion-micro')
      const updatePreview = () => {
        const grams = Math.max(1, Math.round(Number(amountInput.value) || 0))
        const nutrients = nutrientsForFood(food, grams)
        nutrition.innerHTML = `<div class="kc-portion__kcal"><strong>${fmt(nutrients.kcal)}</strong><span>kcal</span></div><div class="kc-portion__macros"><div><span>Protein</span><b>${fmt(nutrients.p, 1)} g</b></div><div><span>Carbs</span><b>${fmt(nutrients.c, 1)} g</b></div><div><span>Fat</span><b>${fmt(nutrients.f, 1)} g</b></div><div><span>Fibre</span><b>${fmt(nutrients.fib, 1)} g</b></div></div><small>${fmt(grams)} ${unit} · ${fmt(grams / 100, 2)} × 100 ${unit}</small>`
        microRoot.innerHTML = microRows(food, grams)
      }
      updatePreview()
      amountInput.addEventListener('input', updatePreview)
      const rawInput = modal.querySelector('#portion-raw')
      if (rawInput) rawInput.addEventListener('input', () => {
        const cooked = cookedFromRaw(food.id, rawInput.value)
        if (!cooked) return
        amountInput.value = cooked
        updatePreview()
        const note = modal.querySelector('#portion-raw-note')
        if (note) note.textContent = `≈ ${fmt(cooked)} ${unit} cooked — amount updated above.`
      })
      modal.querySelectorAll('[data-grams]').forEach(button => button.addEventListener('click', () => {
        amountInput.value = Number(button.dataset.grams)
        updatePreview()
      }))
      modal.querySelectorAll('[data-measure]').forEach(button => button.addEventListener('click', () => {
        amountInput.value = Number(button.dataset.measure)
        updatePreview()
      }))

      const reopen = () => {
        const gramsNow = Math.max(1, Math.round(Number(amountInput.value) || 0))
        const mealNow = modal.querySelector('#portion-meal').value
        const dateNow = modal.querySelector('#portion-date').value || date
        closeModal()
        openPortion(food, { date: dateNow, meal: mealNow, grams: gramsNow, entry, onDone })
      }
      modal.querySelectorAll('[data-remove-measure]').forEach(button => button.addEventListener('click', () => {
        update(() => deleteMeasure(food.id, button.dataset.removeMeasure), { label: 'Remove measure' })
        reopen()
      }))
      modal.querySelector('#measure-form').addEventListener('submit', event => {
        event.preventDefault()
        let saved = false
        update(() => { saved = saveMeasure(food.id, { name: modal.querySelector('#measure-name').value, grams: modal.querySelector('#measure-grams').value }) }, { label: 'Save measure' })
        if (!saved) { toast('Give the measure a name and a positive number of grams.', 'error'); return }
        reopen()
      })
      modal.querySelector('#portion-fav').addEventListener('click', event => {
        update(() => toggleFavorite(food.id), { label: 'Favourite food' })
        const active = getProfile().favorites.includes(food.id)
        event.currentTarget.setAttribute('aria-pressed', String(active))
        event.currentTarget.classList.toggle('is-active', active)
        toast(active ? 'Added to favourites' : 'Removed from favourites')
      })

      modal.querySelector('#portion-save').addEventListener('click', () => {
        const grams = Math.max(1, Math.round(Number(amountInput.value) || 0))
        if (!grams) { toast(`Enter a valid amount in ${unit}.`, 'error'); return }
        const label = `${grams} ${unit}`
        const targetMealValue = modal.querySelector('#portion-meal').value
        const targetDateValue = modal.querySelector('#portion-date').value || date
        update(() => {
          if (editing) removeEntry(date, entry.id)
          addFood(targetDateValue, targetMealValue, food, grams, 1, label)
        }, { label: editing ? 'Edit food entry' : 'Log food' })
        closeModal()
        refresh()
        toast(editing ? 'Entry updated' : `${food.name} added to ${targetMealValue}`, 'ok')
        onDone?.()
      })

      modal.querySelector('#portion-again')?.addEventListener('click', () => {
        const grams = Math.max(1, Math.round(Number(amountInput.value) || 0))
        if (!grams) { toast(`Enter a valid amount in ${unit}.`, 'error'); return }
        const label = `${grams} ${unit}`
        const targetMealValue = modal.querySelector('#portion-meal').value
        const targetDateValue = modal.querySelector('#portion-date').value || date
        update(() => addFood(targetDateValue, targetMealValue, food, grams, 1, label), { label: 'Log food' })
        closeModal()
        refresh()
        toast(`${food.name} added to ${targetMealValue}`, 'ok')
        openFoodPicker({ date: targetDateValue, meal: targetMealValue })
      })

      if (editing) {
        modal.querySelector('#portion-delete').addEventListener('click', async () => {
          const ok = await confirmDialog({ title: 'Delete entry?', message: `Remove ${entry.name} from ${date}?`, confirmLabel: 'Delete', danger: true })
          if (!ok) return
          update(() => removeEntry(date, entry.id), { label: 'Delete entry' })
          closeModal(); refresh(); toast('Entry deleted')
        })
        modal.querySelector('#portion-copy').addEventListener('click', () => {
          update(() => duplicateEntry(date, entry.id), { label: 'Duplicate entry' })
          closeModal(); refresh(); toast('Entry duplicated')
        })
      }
    },
  })
}

function openPlanPortion(food, date, meal) {
  const isLiquid = food.tags?.includes('drink')
  const servingGrams = food.serving?.g || 100
  openModal({
    title: food.name,
    eyebrow: `PLAN · ${relativeDate(date)}`,
    subtitle: `${fmt(food.kcal)} kcal per 100 ${isLiquid ? 'ml' : 'g'} · reference ${fmt(servingGrams)} ${isLiquid ? 'ml' : 'g'}`,
    size: 'sm',
    body: `<form id="plan-portion" class="kc-form"><div class="kc-field"><label for="plan-meal">Meal</label><select id="plan-meal">${mealOptions(meal)}</select></div><div class="kc-field"><label for="plan-grams">Amount (${isLiquid ? 'ml' : 'g'})</label><input id="plan-grams" type="number" min="1" step="5" value="${servingGrams}" data-autofocus></div><div class="kc-plan-preview" id="plan-preview"></div><div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('calendar')} Add to plan</button></div></form>`,
    onMount(modal) {
      const amount = modal.querySelector('#plan-grams')
      const preview = modal.querySelector('#plan-preview')
      const updatePreview = () => {
        const nutrients = nutrientsForFood(food, Number(amount.value) || 0)
        preview.innerHTML = `<b>${fmt(nutrients.kcal)} kcal</b><span>P ${fmt(nutrients.p, 1)} · C ${fmt(nutrients.c, 1)} · F ${fmt(nutrients.f, 1)}</span>`
      }
      amount.addEventListener('input', updatePreview)
      updatePreview()
      modal.querySelector('#plan-portion').addEventListener('submit', event => {
        event.preventDefault()
        const grams = Math.max(1, Number(amount.value) || servingGrams)
        const selectedMeal = modal.querySelector('#plan-meal').value
        update(() => {
          const profile = getProfile()
          if (!profile.plan[date]) profile.plan[date] = { breakfast: [], lunch: [], dinner: [], snacks: [] }
          const plan = profile.plan[date]
          if (!plan[selectedMeal]) plan[selectedMeal] = []
          plan[selectedMeal] = plan[selectedMeal].filter(item => item.foodId !== food.id)
          plan[selectedMeal].push({ foodId: food.id, grams, qty: 1 })
        }, { label: 'Add to meal plan' })
        closeModal(); refresh(); toast('Added to your meal plan')
      })
    },
  })
}

export function openQuickAdd({ date = ui.date, meal = null, entry = null } = {}) {
  const editing = Boolean(entry)
  const targetMeal = meal || mealForNow()
  const nutrients = entry?.nutrients || {}
  const body = `<form id="quick-form" class="kc-form">
    <div class="kc-field"><label for="quick-name">What did you eat?</label><input id="quick-name" type="text" value="${esc(entry?.name || '')}" placeholder="e.g. Homemade chilla" maxlength="80" data-autofocus required></div>
    <div class="kc-form-grid">
      <div class="kc-field"><label for="quick-kcal">Calories (kcal)</label><input id="quick-kcal" type="number" min="0" step="1" inputmode="numeric" value="${esc(nutrients.kcal ?? '')}" required></div>
      <div class="kc-field"><label for="quick-meal">Meal</label><select id="quick-meal">${mealOptions(entry?.meal || targetMeal)}</select></div>
    </div>
    <div class="kc-form-grid kc-form-grid--4">
      <div class="kc-field"><label for="quick-p">Protein (g)</label><input id="quick-p" type="number" min="0" step="0.1" value="${esc(nutrients.p ?? '')}"></div>
      <div class="kc-field"><label for="quick-c">Carbs (g)</label><input id="quick-c" type="number" min="0" step="0.1" value="${esc(nutrients.c ?? '')}"></div>
      <div class="kc-field"><label for="quick-f">Fat (g)</label><input id="quick-f" type="number" min="0" step="0.1" value="${esc(nutrients.f ?? '')}"></div>
      <div class="kc-field"><label for="quick-fib">Fibre (g)</label><input id="quick-fib" type="number" min="0" step="0.1" value="${esc(nutrients.fib ?? '')}"></div>
    </div>
    <div class="kc-form-grid">
      <div class="kc-field"><label for="quick-sug">Sugar (g)</label><input id="quick-sug" type="number" min="0" step="0.1" value="${esc(nutrients.sug ?? '')}"></div>
      <div class="kc-field"><label for="quick-na">Sodium (mg)</label><input id="quick-na" type="number" min="0" step="1" value="${esc(nutrients.na ?? '')}"></div>
    </div>
    <div class="kc-form-grid">
      <div class="kc-field"><label for="quick-cost">Cost (₹, optional)</label><input id="quick-cost" type="number" min="0" step="1" value="${esc(entry?.cost || '')}"></div>
      <div class="kc-macro-check" id="quick-check"></div>
    </div>
    <div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('plus')} ${editing ? 'Save entry' : 'Add to diary'}</button></div>
  </form>`
  openModal({
    title: editing ? 'Edit entry' : 'Quick add',
    eyebrow: editing ? 'EDIT ENTRY' : 'QUICK ADD',
    subtitle: relativeDate(date),
    body,
    size: 'md',
    onMount(modal) {
      const form = modal.querySelector('#quick-form')
      const check = modal.querySelector('#quick-check')
      const updateCheck = () => {
        const kcal = Number(modal.querySelector('#quick-kcal').value) || 0
        const p = Number(modal.querySelector('#quick-p').value) || 0
        const c = Number(modal.querySelector('#quick-c').value) || 0
        const f = Number(modal.querySelector('#quick-f').value) || 0
        const macroKcal = p * 4 + c * 4 + f * 9
        check.innerHTML = `<span>Macros ≈ ${fmt(macroKcal)} kcal</span><small>${Math.abs(macroKcal - kcal) > 80 ? 'A gap of over 80 kcal often means a missing macro.' : 'Close to the calorie value.'}</small>${macroKcal > 0 ? `<button type="button" class="kc-text-btn" id="quick-use-macros">Use ${fmt(macroKcal)} kcal</button>` : ''}`
        check.querySelector('#quick-use-macros')?.addEventListener('click', () => {
          modal.querySelector('#quick-kcal').value = Math.round(macroKcal)
          updateCheck()
        })
      }
      form.querySelectorAll('input').forEach(input => input.addEventListener('input', updateCheck))
      updateCheck()
      form.addEventListener('submit', event => {
        event.preventDefault()
        const name = form.querySelector('#quick-name').value.trim()
        const kcal = Number(form.querySelector('#quick-kcal').value)
        if (!name || !Number.isFinite(kcal) || kcal < 0) { toast('Enter a name and calories.', 'error'); return }
        const selectedMeal = form.querySelector('#quick-meal').value
        const quick = makeQuickEntry({
          name,
          kcal,
          p: Number(form.querySelector('#quick-p').value) || 0,
          c: Number(form.querySelector('#quick-c').value) || 0,
          f: Number(form.querySelector('#quick-f').value) || 0,
          fib: Number(form.querySelector('#quick-fib').value) || 0,
          sug: Number(form.querySelector('#quick-sug').value) || 0,
          na: Number(form.querySelector('#quick-na').value) || 0,
          cost: Number(form.querySelector('#quick-cost').value) || 0,
        })
        update(() => {
          if (editing) removeEntry(date, entry.id)
          addEntry(date, selectedMeal, quick)
        }, { label: editing ? 'Edit quick entry' : 'Quick add' })
        closeModal(); refresh(); toast(editing ? 'Entry updated' : 'Quick entry added')
      })
    },
  })
}

export function openCustomFood({ date = ui.date, meal = null, food = null, name = '', prefill = null, logAfterSave = true } = {}) {
  const editing = Boolean(food)
  const initial = food || prefill || {}
  const tags = new Set(initial.tags || ['v'])
  const micro = initial.micros || {}
  const body = `<form id="custom-food-form" class="kc-form">
    <div class="kc-field"><label for="cf-name">Food name</label><input id="cf-name" type="text" value="${esc(initial.name || name)}" placeholder="e.g. Grandma's rajma" maxlength="80" data-autofocus required></div>
    <div class="kc-form-grid">
      <div class="kc-field"><label for="cf-cat">Category</label><select id="cf-cat">${FOOD_CATEGORIES.map(cat => `<option ${initial.cat === cat ? 'selected' : ''}>${esc(cat)}</option>`).join('')}</select></div>
      <div class="kc-field"><label for="cf-code">Barcode (optional)</label><input id="cf-code" type="text" inputmode="numeric" value="${esc(initial.code || '')}" placeholder="13 digits"></div>
    </div>
    <p class="kc-form-label">Nutrition per 100 g / 100 ml</p>
    <p class="kc-note">Enter label values per 100 g or 100 ml. Every diary entry is logged by grams or millilitres.</p>
    <div class="kc-form-grid kc-form-grid--3">
      <div class="kc-field"><label for="cf-kcal">Calories</label><input id="cf-kcal" type="number" min="0" step="1" value="${esc(initial.kcal ?? '')}" required></div>
      <div class="kc-field"><label for="cf-p">Protein (g)</label><input id="cf-p" type="number" min="0" step="0.1" value="${esc(initial.p ?? '')}"></div>
      <div class="kc-field"><label for="cf-c">Carbs (g)</label><input id="cf-c" type="number" min="0" step="0.1" value="${esc(initial.c ?? '')}"></div>
      <div class="kc-field"><label for="cf-f">Fat (g)</label><input id="cf-f" type="number" min="0" step="0.1" value="${esc(initial.f ?? '')}"></div>
      <div class="kc-field"><label for="cf-fib">Fibre (g)</label><input id="cf-fib" type="number" min="0" step="0.1" value="${esc(initial.fib ?? '')}"></div>
      <div class="kc-field"><label for="cf-sug">Sugar (g)</label><input id="cf-sug" type="number" min="0" step="0.1" value="${esc(initial.sug ?? '')}"></div>
      <div class="kc-field"><label for="cf-na">Sodium (mg)</label><input id="cf-na" type="number" min="0" step="1" value="${esc(initial.na ?? '')}"></div>
      <div class="kc-field"><label for="cf-cost">Cost / 100 g (₹)</label><input id="cf-cost" type="number" min="0" step="0.5" value="${esc(initial.cost ?? '')}"></div>
    </div>
    <p class="kc-form-label">Diet tags</p>
    <div class="kc-check-grid">${[['v', 'Vegetarian'], ['vg', 'Vegan'], ['hp', 'High protein'], ['lc', 'Low calorie'], ['gf', 'Gluten free'], ['in', 'Indian'], ['q', 'Quick'], ['drink', 'Drink']].map(([id, label]) => `<label class="kc-check"><input type="checkbox" value="${id}" ${tags.has(id) ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div>
    <details class="kc-details"><summary>Micronutrients (optional, per 100 g)</summary><div class="kc-form-grid kc-form-grid--3">${MICRO_TARGETS.map(item => `<div class="kc-field"><label for="cf-m-${item.key}">${item.label} (${item.unit})</label><input id="cf-m-${item.key}" type="number" min="0" step="0.1" value="${esc(micro[item.key] ?? '')}"></div>`).join('')}</div></details>
    <div class="kc-form-actions">${editing ? '<button type="button" class="kc-btn kc-btn--danger kc-btn--soft" id="cf-delete">Delete food</button>' : ''}<button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('check')} ${editing ? 'Save food' : 'Create food'}</button></div>
  </form>`

  openModal({
    title: editing ? 'Edit custom food' : 'Create a food',
    eyebrow: 'YOUR FOOD DATABASE',
    subtitle: 'Saved locally. It appears in search straight away.',
    body,
    size: 'lg',
    onMount(modal) {
      const form = modal.querySelector('#custom-food-form')
      form.addEventListener('submit', event => {
        event.preventDefault()
        const name = form.querySelector('#cf-name').value.trim()
        const kcal = Number(form.querySelector('#cf-kcal').value)
        if (!name || !Number.isFinite(kcal)) { toast('Add a name and calories.', 'error'); return }
        const selectedTags = [...form.querySelectorAll('.kc-check input:checked')].map(input => input.value)
        if (!selectedTags.length) selectedTags.push('v')
        const customFood = {
          id: food?.id || `custom-${uid('food')}`,
          name,
          cat: form.querySelector('#cf-cat').value,
          tags: selectedTags,
          per: 100,
          kcal: Math.max(0, kcal),
          p: Math.max(0, Number(form.querySelector('#cf-p').value) || 0),
          c: Math.max(0, Number(form.querySelector('#cf-c').value) || 0),
          f: Math.max(0, Number(form.querySelector('#cf-f').value) || 0),
          fib: Math.max(0, Number(form.querySelector('#cf-fib').value) || 0),
          sug: Math.max(0, Number(form.querySelector('#cf-sug').value) || 0),
          na: Math.max(0, Number(form.querySelector('#cf-na').value) || 0),
          serving: food?.serving || (selectedTags.includes('drink') ? { label: '100 ml', g: 100 } : { label: '100 g', g: 100 }),
          micros: Object.fromEntries(MICRO_TARGETS.map(item => [item.key, Math.max(0, Number(form.querySelector(`#cf-m-${item.key}`).value) || 0)])),
          cost: Math.max(0, Number(form.querySelector('#cf-cost').value) || 0),
          code: form.querySelector('#cf-code').value.trim() || undefined,
          custom: true,
        }
        if (editing && customFood.code === '') delete customFood.code
        update(() => saveCustomFood(customFood), { label: editing ? 'Edit custom food' : 'Create custom food' })
        closeModal(); refresh(); toast(editing ? 'Custom food updated' : 'Custom food created')
        if (logAfterSave) openPortion(customFood, { date, meal: meal || mealForNow() })
      })
      modal.querySelector('#cf-delete')?.addEventListener('click', async () => {
        const ok = await confirmDialog({ title: 'Delete custom food?', message: 'Past diary entries keep their recorded nutrition. This food will disappear from search.', confirmLabel: 'Delete', danger: true })
        if (!ok) return
        update(() => deleteCustomFood(food.id), { label: 'Delete custom food' })
        closeModal(); refresh(); toast('Custom food deleted')
      })
    },
  })
}

export function openRecipeLog(recipe, { date = ui.date, meal = null } = {}) {
  const totals = recipeTotals(recipe)
  const totalGrams = Math.max(1, totals.totalGrams)
  const defaultGrams = Math.max(1, totals.servingGrams)
  openModal({
    title: recipe.name,
    eyebrow: 'LOG A RECIPE',
    subtitle: `${fmt(totals.total.kcal)} kcal in ${fmt(totalGrams)} g${totals.cookedGrams ? ' cooked' : ''} · about ${fmt(defaultGrams)} g per serving`,
    size: 'sm',
    body: `<form id="recipe-log" class="kc-form"><div class="kc-form-grid"><div class="kc-field"><label for="rl-meal">Meal</label><select id="rl-meal">${mealOptions(meal || mealForNow())}</select></div><div class="kc-field"><label for="rl-grams">Amount (g)</label><input id="rl-grams" type="number" min="1" step="5" value="${defaultGrams}" data-autofocus></div></div><div class="kc-plan-preview" id="rl-preview"></div><div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('plus')} Add to diary</button></div></form>`,
    onMount(modal) {
      const gramsInput = modal.querySelector('#rl-grams')
      const preview = modal.querySelector('#rl-preview')
      const updatePreview = () => {
        const grams = Math.max(1, Number(gramsInput.value) || 0)
        const factor = grams / totalGrams
        preview.innerHTML = `<b>${fmt(totals.total.kcal * factor)} kcal</b><span>${fmt(grams)} g · P ${fmt(totals.total.p * factor, 1)} · C ${fmt(totals.total.c * factor, 1)} · F ${fmt(totals.total.f * factor, 1)}</span>`
      }
      gramsInput.addEventListener('input', updatePreview)
      updatePreview()
      modal.querySelector('#recipe-log').addEventListener('submit', event => {
        event.preventDefault()
        const grams = Math.max(1, Math.round(Number(gramsInput.value) || defaultGrams))
        const selectedMeal = modal.querySelector('#rl-meal').value
        update(() => addRecipe(date, selectedMeal, recipe, grams), { label: 'Log recipe' })
        closeModal(); refresh(); toast(`${recipe.name} added`)
      })
    },
  })
}

export function openRecipeBuilder(recipe = null, { mode = recipe ? 'edit' : 'create' } = {}) {
  const editing = mode === 'edit'
  let items = recipe ? recipe.items.map(item => ({ ...item })) : []
  let name = recipe?.name || ''
  let servings = recipe?.servings || 2
  let minutes = recipe?.minutes || 15
  let cookedGrams = recipe?.cookedGrams || 0
  let steps = recipe?.steps?.join('\n') || ''
  const body = `<form id="recipe-form" class="kc-form">
    <div class="kc-form-grid"><div class="kc-field"><label for="recipe-name">Recipe name</label><input id="recipe-name" type="text" value="${esc(name)}" placeholder="e.g. Sunday chicken bowl" maxlength="80" data-autofocus required></div><div class="kc-field"><label for="recipe-servings">Servings</label><input id="recipe-servings" type="number" min="1" max="20" step="1" value="${servings}"></div></div>
    <div class="kc-form-grid"><div class="kc-field"><label for="recipe-minutes">Minutes</label><input id="recipe-minutes" type="number" min="1" max="300" step="1" value="${minutes}"></div><div class="kc-field"><label for="recipe-tag">Style</label><select id="recipe-tag"><option value="balanced">Balanced</option><option value="high protein">High protein</option><option value="vegetarian">Vegetarian</option><option value="quick">Quick</option></select></div><div class="kc-field"><label for="recipe-cooked">Cooked weight (g, optional)</label><input id="recipe-cooked" type="number" min="1" step="5" value="${cookedGrams || ''}" placeholder="weigh the dish"></div></div>
    <p class="kc-form-label">Ingredients</p>
    <div class="kc-ingredient-add"><select id="recipe-food" aria-label="Ingredient">${FOOD_CATEGORIES.map(cat => `<optgroup label="${esc(cat)}">${foodList().filter(food => food.cat === cat).map(food => `<option value="${food.id}">${esc(food.name)}</option>`).join('')}</optgroup>`).join('')}</select><input id="recipe-grams" type="number" min="1" step="5" value="100" aria-label="Ingredient grams"><button type="button" class="kc-btn kc-btn--soft" id="recipe-add">${icon('plus')} Add</button></div>
    <div id="recipe-items" class="kc-recipe-items"></div>
    <div id="recipe-totals" class="kc-recipe-totals"></div>
    <div class="kc-field"><label for="recipe-steps">Method (one step per line)</label><textarea id="recipe-steps" rows="3" placeholder="Mix, cook, serve…">${esc(steps)}</textarea></div>
    <div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('check')} ${editing ? 'Save recipe' : 'Create recipe'}</button></div>
  </form>`

  openModal({
    title: editing ? 'Edit recipe' : 'Recipe builder',
    eyebrow: 'YOUR KITCHEN',
    subtitle: 'Combine foods once, then log the exact grams you eat.',
    body,
    size: 'lg',
    onMount(modal) {
      const nameInput = modal.querySelector('#recipe-name')
      const servingsInput = modal.querySelector('#recipe-servings')
      const itemsRoot = modal.querySelector('#recipe-items')
      const totalsRoot = modal.querySelector('#recipe-totals')
      const foodSelect = modal.querySelector('#recipe-food')
      const gramsInput = modal.querySelector('#recipe-grams')

      const render = () => {
        itemsRoot.innerHTML = items.length ? items.map((item, index) => {
          const food = findFood(item.foodId)
          if (!food) return ''
          const nutrients = nutrientsForFood(food, item.g)
          return `<div class="kc-recipe-item"><span>${esc(food.name)}</span><input type="number" min="1" step="5" value="${item.g}" data-index="${index}" aria-label="${esc(food.name)} grams"><small>${fmt(nutrients.kcal)} kcal</small><button type="button" data-remove="${index}" aria-label="Remove ${esc(food.name)}">${icon('close')}</button></div>`
        }).join('') : '<p class="kc-note">Add at least one ingredient.</p>'
        itemsRoot.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => { items.splice(Number(button.dataset.remove), 1); render() }))
        itemsRoot.querySelectorAll('input[data-index]').forEach(input => input.addEventListener('change', () => { items[Number(input.dataset.index)].g = Math.max(1, Number(input.value) || 1); render() }))
        const totals = { kcal: 0, p: 0, c: 0, f: 0, grams: 0 }
        for (const item of items) {
          const food = findFood(item.foodId)
          if (!food) continue
          const nutrients = nutrientsForFood(food, item.g)
          totals.kcal += nutrients.kcal; totals.p += nutrients.p; totals.c += nutrients.c; totals.f += nutrients.f; totals.grams += item.g
        }
        const count = Math.max(1, Number(servingsInput.value) || 1)
        const cookedNow = Math.max(0, Number(modal.querySelector('#recipe-cooked').value) || 0)
        const totalGrams = cookedNow > 0 ? cookedNow : totals.grams
        totalsRoot.innerHTML = `<div><span>Whole recipe</span><b>${fmt(totals.kcal)} kcal</b><small>${fmt(totalGrams)} g${cookedNow > 0 ? ' cooked' : ''}</small></div><div><span>Per serving</span><b>${fmt(totals.kcal / count)} kcal</b><small>${fmt(totalGrams / count)} g · P ${fmt(totals.p / count, 1)} · C ${fmt(totals.c / count, 1)} · F ${fmt(totals.f / count, 1)}</small></div>`
      }

      modal.querySelector('#recipe-add').addEventListener('click', () => {
        const food = findFood(foodSelect.value)
        const grams = Math.max(1, Number(gramsInput.value) || 100)
        if (!food) return
        const existing = items.findIndex(item => item.foodId === food.id)
        if (existing >= 0) items[existing].g += grams
        else items.push({ foodId: food.id, g: grams })
        render()
      })
      servingsInput.addEventListener('input', render)
      modal.querySelector('#recipe-cooked').addEventListener('input', render)
      render()

      modal.querySelector('#recipe-form').addEventListener('submit', event => {
        event.preventDefault()
        if (!nameInput.value.trim()) { toast('Name your recipe.', 'error'); return }
        if (!items.length) { toast('Add at least one ingredient.', 'error'); return }
        const recipeData = {
          id: recipe?.id || `recipe-${uid('r')}`,
          name: nameInput.value.trim(),
          servings: Math.max(1, Number(servingsInput.value) || 1),
          minutes: Math.max(1, Number(modal.querySelector('#recipe-minutes').value) || 15),
          cookedGrams: Math.max(0, Number(modal.querySelector('#recipe-cooked').value) || 0) || undefined,
          tags: [modal.querySelector('#recipe-tag').value],
          items: items.map(item => ({ ...item })),
          steps: modal.querySelector('#recipe-steps').value.split('\n').map(step => step.trim()).filter(Boolean),
          custom: true,
        }
        update(() => saveRecipe(recipeData), { label: editing ? 'Edit recipe' : 'Create recipe' })
        closeModal(); refresh(); toast(editing ? 'Recipe updated' : 'Recipe created')
      })
    },
  })
}

/**
 * Paste a recipe, read its ingredient lines, then hand the matched foods to
 * the recipe builder. Parsing is local and nothing is saved until you save.
 */
export function openRecipeImport() {
  let parsed = parseRecipeText('')
  let timer = null
  const body = `<form id="import-form" class="kc-form">
    <div class="kc-field"><label for="import-text">Paste the ingredient list</label><textarea id="import-text" rows="8" placeholder="Paneer bhurji&#10;Serves 2&#10;250 g paneer&#10;1 cup tomato, chopped&#10;2 tsp ghee" data-autofocus></textarea></div>
    <p class="kc-meta">One ingredient per line. Grams, kilograms, cups, katoris, spoons, pieces and slices are read against the offline database. Anything it cannot match is left for you to choose.</p>
    <div id="import-summary" class="kc-import-summary"></div>
    <div id="import-rows" class="kc-import-rows"></div>
    <div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button type="submit" class="kc-btn" id="import-submit" disabled>${icon('check')} Review in builder</button></div>
  </form>`

  openModal({
    title: 'Import a recipe',
    eyebrow: 'YOUR KITCHEN',
    subtitle: 'Turn pasted ingredients into gram-accurate recipe items.',
    body,
    size: 'lg',
    onMount(modal) {
      const text = modal.querySelector('#import-text')
      const rowsRoot = modal.querySelector('#import-rows')
      const summary = modal.querySelector('#import-summary')
      const submit = modal.querySelector('#import-submit')

      const render = () => {
        if (!parsed.lines.length) {
          summary.innerHTML = '<span>Nothing read yet. Paste the list above.</span>'
          rowsRoot.innerHTML = ''
          submit.disabled = true
          return
        }
        let kcal = 0
        for (const line of parsed.lines) {
          const food = line.foodId ? findFood(line.foodId) : null
          if (food && line.grams) kcal += nutrientsForFood(food, line.grams).kcal
        }
        const needChoice = parsed.lines.filter(line => !line.foodId).length
        summary.innerHTML = `<b>${parsed.lines.length} ingredient${parsed.lines.length === 1 ? '' : 's'} read</b><span>${parsed.lines.length - needChoice} matched${needChoice ? ` · ${needChoice} to choose` : ''} · ${fmt(kcal)} kcal</span>`

        rowsRoot.innerHTML = parsed.lines.map((line, index) => {
          const food = line.foodId ? findFood(line.foodId) : null
          if (food) {
            const lineKcal = line.grams ? nutrientsForFood(food, line.grams).kcal : 0
            return `<div class="kc-import-row"><span class="kc-import-row__name"><b>${esc(food.name)}</b><small>${esc(line.raw)}</small></span><input type="number" min="1" step="5" value="${line.grams || 1}" data-grams="${index}" aria-label="${esc(food.name)} grams"><em>${fmt(lineKcal)} kcal</em><button type="button" data-drop="${index}" aria-label="Remove ${esc(food.name)}">${icon('close')}</button></div>`
          }
          return `<div class="kc-import-row is-unmatched"><span class="kc-import-row__name"><b>${esc(line.raw)}</b><small>No match in the food database</small></span><select data-pick="${index}" aria-label="Choose a food for ${esc(line.raw)}"><option value="">Choose a food…</option>${FOOD_CATEGORIES.map(cat => `<optgroup label="${esc(cat)}">${foodList().filter(food => food.cat === cat).map(food => `<option value="${food.id}">${esc(food.name)}</option>`).join('')}</optgroup>`).join('')}</select><button type="button" data-drop="${index}" aria-label="Remove this line">${icon('close')}</button></div>`
        }).join('')

        rowsRoot.querySelectorAll('[data-drop]').forEach(button => button.addEventListener('click', () => {
          parsed.lines.splice(Number(button.dataset.drop), 1)
          render()
        }))
        rowsRoot.querySelectorAll('input[data-grams]').forEach(input => input.addEventListener('change', () => {
          const line = parsed.lines[Number(input.dataset.grams)]
          if (!line) return
          line.grams = Math.max(1, Number(input.value) || 1)
          render()
        }))
        rowsRoot.querySelectorAll('select[data-pick]').forEach(select => select.addEventListener('change', () => {
          const line = parsed.lines[Number(select.dataset.pick)]
          const food = select.value ? findFood(select.value) : null
          if (!line) return
          if (food) {
            line.foodId = food.id
            line.foodName = food.name
            line.grams = line.grams || Number(food.serving?.g) || 100
            line.matched = true
          } else {
            line.foodId = null
            line.foodName = null
            line.matched = false
          }
          render()
        }))
        submit.disabled = !parsed.lines.some(line => line.foodId && line.grams)
      }

      const run = () => { parsed = parseRecipeText(text.value); render() }
      text.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 220) })
      modal.addEventListener('keydown', event => { if (event.key === 'Escape') clearTimeout(timer) })
      render()

      modal.querySelector('#import-form').addEventListener('submit', event => {
        event.preventDefault()
        const items = []
        for (const line of parsed.lines) {
          if (!line.foodId || !line.grams) continue
          const existing = items.find(item => item.foodId === line.foodId)
          if (existing) existing.g += line.grams
          else items.push({ foodId: line.foodId, g: line.grams })
        }
        if (!items.length) { toast('Choose at least one ingredient.', 'error'); return }
        closeModal()
        openRecipeBuilder({
          name: parsed.name || '',
          servings: parsed.servings || 1,
          minutes: parsed.minutes || 15,
          items,
          steps: [],
        }, { mode: 'create' })
      })
    },
  })
}
