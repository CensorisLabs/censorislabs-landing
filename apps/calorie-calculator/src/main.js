import './shared/base.css'
import './components.css'
import './app.css'
import { mountApp } from './shared/shell.js'
import { APP_NAME } from './shared/brand.js'
import {
  state,
  getProfile,
  getDay,
  getTargets,
  update,
  persist,
  subscribe,
  undo,
  syncAchievements,
  logWater,
  profileStats,
  addDays,
  todayKey,
  dateKey,
  relativeDate,
  prettyDate,
  setWellbeing,
  exportPayload,
  MEALS,
} from './lib/store.js'
import { formatVolume, greeting, targetsFor } from './lib/calc.js'
import { icon, toast, esc } from './lib/ui.js'
import { bindRenderer, ui, go, stepDate, goToday, setDate, on, handleAction, handleForm } from './lib/runtime.js'
import { scheduleAutoSnapshot } from './lib/snapshots.js'

const NAV = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'diary', label: 'Diary', icon: 'book' },
  { id: 'progress', label: 'Progress', icon: 'chart' },
  { id: 'health', label: 'Health', icon: 'heart' },
  { id: 'plan', label: 'Plan', icon: 'utensils' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'studio', label: 'Studio', icon: 'flask' },
  { id: 'more', label: 'More', icon: 'settings' },
]

// Views are loaded on first visit. The first paint only pays for Today, and a
// navigation fetches its view once and keeps it in memory for the session.
const VIEW_LOADERS = {
  today: () => import('./views/today.js').then(module => module.renderToday),
  diary: () => import('./views/diary.js').then(module => module.renderDiary),
  progress: () => import('./views/progress.js').then(module => module.renderProgress),
  health: () => import('./views/health.js').then(module => module.renderHealth),
  plan: () => import('./views/plan.js').then(module => module.renderPlan),
  calendar: () => import('./views/calendar.js').then(module => module.renderCalendar),
  studio: () => import('./views/studio.js').then(module => module.renderStudio),
  more: () => import('./views/more.js').then(module => module.renderMore),
}
const viewCache = new Map()

function hasView(view) {
  return Object.prototype.hasOwnProperty.call(VIEW_LOADERS, view)
}

function loadView(view) {
  const key = hasView(view) ? view : 'today'
  if (!viewCache.has(key)) {
    viewCache.set(key, VIEW_LOADERS[key]().catch(error => {
      console.warn(`${APP_NAME}: could not load the ${key} view`, error)
      return null
    }))
  }
  return viewCache.get(key)
}

mountApp({
  appId: 'calorie-calculator',
  eyebrow: `HEALTH · ${APP_NAME.toUpperCase()} DAILY TRACKER`,
  title: 'A clearer daily target.',
  description: 'Track food, energy, protein, fibre and water in one private place. Built for real days, not perfect ones.',
  content: `<div class="kc-app" id="absolute-cal-app">
    <header class="kc-datebar">
      <nav class="kc-weekstrip" id="kc-weekstrip" aria-label="Recent days"></nav>
      <div class="kc-datebar__identity">
        <div><p class="kc-eyebrow" id="kc-date-eyebrow">TODAY</p><h1 id="kc-greeting">Hello</h1><p class="kc-date-sub" id="kc-date-sub"></p></div>
      </div>
      <div class="kc-datebar__tools">
        <span class="kc-streak-chip" id="kc-streak-chip"></span>
        <div class="kc-date-nav"><button type="button" class="kc-icon-btn" data-action="app:prev" aria-label="Previous day">${icon('left')}</button><button type="button" class="kc-date-pill" id="kc-date-button" data-action="app:date" aria-label="Choose a date">Today</button><button type="button" class="kc-icon-btn" data-action="app:next" aria-label="Next day">${icon('right')}</button></div>
        <button type="button" class="kc-btn kc-btn--ghost kc-btn--sm" id="kc-today-button" data-action="app:today">Today</button>
        <button type="button" class="kc-icon-btn" data-action="app:undo" aria-label="Undo last change" title="Undo">${icon('undo')}</button>
        <button type="button" class="kc-avatar" id="kc-avatar" data-action="app:profile" aria-label="Open profile switcher">🌿</button>
      </div>
    </header>
    <nav class="kc-top-nav" aria-label="Tracker sections">${NAV.map(item => `<button type="button" class="kc-top-nav__item" data-action="app:nav" data-view="${item.id}">${icon(item.icon)}<span>${item.label}</span></button>`).join('')}</nav>
    <section class="kc-view-root" id="kc-view" aria-live="polite"></section>
    <nav class="kc-bottom-nav" aria-label="Tracker sections">${NAV.map(item => `<button type="button" class="kc-bottom-nav__item" data-action="app:nav" data-view="${item.id}">${icon(item.icon)}<span>${item.label}</span></button>`).join('')}</nav>
    <button type="button" class="kc-fab" data-action="app:quick" aria-label="Quick actions">${icon('plus')}</button>
    <div class="kc-offline-chip" id="kc-offline" hidden>${icon('offline')} Offline — everything still works</div>
  </div>`,
})

const $ = selector => document.querySelector(selector)
let onboardingShown = false
let booted = false
let lastAchievementCheck = 0
let lastView = ''
let renderSeq = 0
let renderQueued = false

function applyTheme() {
  document.documentElement.dataset.kcAccent = state.settings.accent || 'lime'
  document.documentElement.dataset.kcDensity = state.settings.density || 'comfortable'
  document.documentElement.dataset.kcTheme = state.settings.theme || 'dark'
  document.documentElement.dataset.kcNature = state.settings.nature ? 'true' : 'false'
}

function updateHeader() {
  const profile = getProfile()
  const stats = profileStats(profile.id)
  const dateEyebrow = ui.date === todayKey() ? 'TODAY' : relativeDate(ui.date).toUpperCase()
  const eyebrow = $('#kc-date-eyebrow')
  if (eyebrow) eyebrow.textContent = dateEyebrow
  const greetingNode = $('#kc-greeting')
  if (greetingNode) greetingNode.textContent = ui.date === todayKey() ? greeting(profile.name) : prettyDate(ui.date, { weekday: 'long', day: 'numeric', month: 'long' })
  const avatar = $('#kc-avatar')
  if (avatar) { avatar.textContent = profile.emoji || '🌿'; avatar.setAttribute('aria-label', `Open profiles — ${profile.name}`) }
  const dateSub = $('#kc-date-sub')
  if (dateSub) dateSub.textContent = `${fmtTargets()} · ${profile.diet === 'omnivore' ? 'all foods' : profile.diet} · ${state.profiles.length} profile${state.profiles.length === 1 ? '' : 's'}`
  const dateButton = $('#kc-date-button')
  if (dateButton) { dateButton.textContent = ui.date === todayKey() ? 'Today' : prettyDate(ui.date); dateButton.classList.toggle('is-past', ui.date < todayKey()) }
  const todayButton = $('#kc-today-button')
  if (todayButton) todayButton.hidden = ui.date === todayKey()
  const streak = $('#kc-streak-chip')
  if (streak) { streak.innerHTML = `${icon('flame')} ${stats.currentStreak} day${stats.currentStreak === 1 ? '' : 's'}`; streak.classList.toggle('is-empty', stats.currentStreak === 0) }
  document.querySelectorAll('[data-action="app:nav"]').forEach(button => {
    const active = button.dataset.view === ui.view
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-current', active ? 'page' : 'false')
  })
  const offline = $('#kc-offline')
  if (offline) offline.hidden = navigator.onLine
  updateWeekstrip()
}

// A short strip of recent days, like a phone tracker's date row.
function updateWeekstrip() {
  const strip = $('#kc-weekstrip')
  if (!strip) return
  const end = todayKey()
  const days = Array.from({ length: 7 }, (_, index) => addDays(end, index - 6))
  strip.innerHTML = days.map(date => {
    const active = date === ui.date
    const stamp = new Date(`${date}T00:00:00`)
    const weekday = stamp.toLocaleDateString('en-IN', { weekday: 'short' })
    return `<button type="button" class="kc-weekstrip__day ${active ? 'is-active' : ''}" data-action="app:day" data-date="${esc(date)}" aria-pressed="${active}" aria-label="${esc(prettyDate(date))}"><span>${esc(weekday)}</span><b>${String(stamp.getDate()).padStart(2, '0')}</b></button>`
  }).join('') + `<button type="button" class="kc-weekstrip__today" data-action="app:date" aria-label="Open the date picker">${icon('calendar')}</button>`
}

function fmtTargets() {
  const target = targetsFor(getProfile())
  return `${target.kcal.toLocaleString('en-IN')} kcal target`
}

function scheduleRender() {
  if (renderQueued) return
  renderQueued = true
  const paint = () => {
    renderQueued = false
    render()
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(paint)
  else window.setTimeout(paint, 0)
}

async function render() {
  applyTheme()
  updateHeader()
  const root = $('#kc-view')
  if (!root) return
  const seq = ++renderSeq
  const scrollY = window.scrollY
  const active = document.activeElement
  const activeId = active && active.id && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) ? active.id : ''
  const selectionStart = active?.selectionStart
  const selectionEnd = active?.selectionEnd
  const viewChanged = ui.view !== lastView
  const viewFunction = await loadView(ui.view)
  // A faster navigation may have superseded this render while its view loaded.
  if (seq !== renderSeq || !viewFunction) return
  viewFunction(root)
  if (viewChanged) {
    root.classList.add('is-entering')
    window.setTimeout(() => root.classList.remove('is-entering'), 260)
    window.scrollTo({ top: 0, behavior: 'auto' })
    lastView = ui.view
  } else {
    window.scrollTo({ top: scrollY, behavior: 'auto' })
  }
  if (activeId) {
    const element = document.getElementById(activeId)
    if (element) {
      element.focus({ preventScroll: true })
      try { element.setSelectionRange(selectionStart, selectionEnd) } catch { /* select elements do not support selection */ }
    }
  }
  if (booted && Date.now() - lastAchievementCheck > 2500) {
    lastAchievementCheck = Date.now()
    const unlocked = syncAchievements()
    if (unlocked.length) {
      toast(`Badge unlocked: ${unlocked.slice(0, 2).map(item => item.name).join(', ')}${unlocked.length > 2 ? ` +${unlocked.length - 2}` : ''}`)
    }
  }
  booted = true
  if (!state.onboarded && !onboardingShown) {
    onboardingShown = true
    window.setTimeout(() => import('./views/onboarding.js').then(module => module.openOnboarding()), 350)
  }
}

on('app:nav', element => {
  const view = element.dataset.view
  if (!hasView(view)) return
  try { sessionStorage.setItem('absolute-cal-view', view) } catch { /* private mode */ }
  go(view)
})
on('app:prev', () => stepDate(-1))
on('app:day', element => setDate(element.dataset.date))
on('app:next', () => stepDate(1))
on('app:today', () => goToday())
on('app:date', () => import('./lib/dialogs-app.js').then(module => module.openDatePicker()))
on('app:profile', () => import('./lib/dialogs-app.js').then(module => module.openProfileSwitcher()))
on('app:quick', () => import('./lib/dialogs-quick.js').then(module => module.openQuickActions()))
on('app:undo', () => {
  const label = undo()
  toast(label ? `Undid: ${label}` : 'Nothing to undo', label ? 'ok' : 'error')
})

document.addEventListener('click', event => {
  const element = event.target.closest('[data-action]')
  if (!element) return
  if (!element.matches('input, select, textarea')) event.preventDefault()
  handleAction(element.dataset.action, element, event)
})
document.addEventListener('submit', event => {
  const form = event.target.closest('[data-form]')
  if (!form) return
  event.preventDefault()
  handleForm(form.dataset.form, form, event)
})

window.addEventListener('online', () => { updateHeader(); toast('Back online') })
window.addEventListener('offline', () => { updateHeader(); toast(`Offline — ${APP_NAME} keeps working`) })
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  window.__absoluteCalInstallPrompt = event
})

document.addEventListener('keydown', event => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable
  if (document.querySelector('.kc-modal-backdrop')) return
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !typing) {
    event.preventDefault()
    const label = undo()
    toast(label ? `Undid: ${label}` : 'Nothing to undo', label ? 'ok' : 'error')
    return
  }
  if (typing) return
  if (event.key === '/') { event.preventDefault(); import('./lib/dialogs-food.js').then(module => module.openFoodPicker({ date: ui.date, meal: null })) }
  else if (event.key.toLowerCase() === 'n') { event.preventDefault(); import('./lib/dialogs-food.js').then(module => module.openQuickAdd({ date: ui.date, meal: null })) }
  else if (event.key.toLowerCase() === 'w') {
    event.preventDefault()
    update(() => logWater(ui.date, 250), { label: 'Log water' })
    toast('+250 ml water')
  } else if (event.key.toLowerCase() === 's') {
    event.preventDefault()
    update(() => setWellbeing('steps', daySteps() + 2500, ui.date), { label: 'Add steps' })
    toast(`+2,500 steps`)
  } else if (event.key.toLowerCase() === 'd') { event.preventDefault(); go('diary') }
  else if (event.key.toLowerCase() === 'p') { event.preventDefault(); go('progress') }
  else if (event.key.toLowerCase() === 't') { event.preventDefault(); goToday() }
  else if (event.key === '?') { event.preventDefault(); import('./lib/dialogs-app.js').then(module => module.openShortcuts()) }
})

function daySteps() {
  return Number(getDay(ui.date).steps || 0)
}

window.addEventListener('censorislabs:save-error', () => toast('Local storage is full or unavailable. Export a backup.', 'error'))

subscribe(() => {
  scheduleRender()
  scheduleAutoSnapshot(exportPayload)
})
bindRenderer(scheduleRender)

try {
  const savedView = sessionStorage.getItem('absolute-cal-view')
  if (savedView && hasView(savedView)) ui.view = savedView
} catch { /* private mode */ }

render()
scheduleAutoSnapshot(exportPayload, 5000)
warmOfflineViews()

// Lazy views are fetched when first opened. Warm the rest while the device is
// idle so the service worker has them cached and every section keeps working
// offline after the first online load.
function warmOfflineViews() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return
  const names = Object.keys(VIEW_LOADERS).filter(name => name !== ui.view)
  const idle = callback => {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(callback, { timeout: 3000 })
    else window.setTimeout(callback, 900)
  }
  const preload = index => {
    if (index >= names.length) return
    loadView(names[index]).finally(() => idle(() => preload(index + 1)))
  }
  idle(() => preload(0))
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(registration => {
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing
        installing?.addEventListener('statechange', () => {
          // Only announce a genuinely newer build, not the first install.
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            notify('Update ready', `A new version is downloaded. Reopen ${APP_NAME} to use it — your diary is safe.`)
          }
        })
      })
    }).catch(() => { /* offline cache is a progressive enhancement */ })
  })
}

let lastWaterReminder = 0
let lastMealReminder = ''
function checkReminders() {
  if (!state.settings.reminders) return
  const profile = getProfile()
  const targets = getTargets(profile)
  const day = getDay(ui.date)
  const now = Date.now()
  if (state.settings.reminders.water && now - lastWaterReminder > (state.settings.waterInterval || 90) * 60000) {
    if ((day.water || 0) < targets.water * 0.75) {
      lastWaterReminder = now
      notify('Time for water', `${formatVolume(Math.max(0, targets.water - (day.water || 0)))} still to go today.`)
    }
  }
  if (state.settings.reminders.meals) {
    const hour = new Date().getHours()
    const meal = hour === 8 ? 'breakfast' : hour === 13 ? 'lunch' : hour === 20 ? 'dinner' : null
    if (meal) {
      const key = `${dateKey()}-${meal}`
      if (lastMealReminder !== key && (getDay(dateKey()).meals[meal] || []).length === 0) {
        lastMealReminder = key
        notify(`${APP_NAME} check-in`, `${MEALS.find(item => item.id === meal)?.name} is not logged yet. A quick entry is enough.`)
      }
    }
  }
}
function notify(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: './icon.svg', tag: 'absolute-cal-reminder' })
    else toast(body)
  } catch { toast(body) }
}
window.setInterval(checkReminders, 60000)
