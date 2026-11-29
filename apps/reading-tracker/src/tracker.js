import { addDays, addMonths, fmtDayMonth, fmtLong, fmtMonthYear, monthGrid, parseISO, todayISO, toISO } from './lib/dates.js'
import { buildPlan, dayStatus, currentTarget, difficultyOf, DIFFICULTIES, reschedulePlan } from './lib/plan.js'
import { buddyMood, buddyLine, computeStreaks, finishedInYear, lastDays, levelInfo, readingDates, totals, weekMinutes, xpOf } from './lib/stats.js'
import { booksCSV, notesCSV, quotesCSV, sessionsCSV } from './lib/csv.js'
import { plainBackup, encryptBackup, decryptBackup, readBackupText } from './lib/crypto.js'
import { finishForecast, isValidIsbn, markdownArchive, plansToICS, rateFlashcard, recommendBook, weeklyDigest } from './lib/extended.js'
import { parseGoodreads } from './lib/goodreads.js'
import { createSnapshotKeeper } from '../../shared/vault.js'

const STORE_KEY = 'censorislabs-reading-tracker-v1'
const LEGACY_KEY = 'reading-tracker-state'
const BACKUP_KEY = 'censorislabs-reading-tracker-v1-previous'
const CORRUPT_KEY = 'censorislabs-reading-tracker-v1-unreadable'
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const AVATARS = ['📚', '🐛', '🐙', '🦊', '🐈', '🦉', '🐸', '🦕', '🐝']
const STATUSES = [['reading', 'Reading'], ['planning', 'Want to read'], ['finished', 'Finished'], ['paused', 'Paused'], ['dnf', 'Did not finish'], ['reference', 'Reference']]
const $ = (s, root = document) => root.querySelector(s)
const $$ = (s, root = document) => [...root.querySelectorAll(s)]
const uid = () => crypto.randomUUID?.() || `rt-${Date.now()}-${Math.random().toString(36).slice(2)}`
const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const clamp = (n, a, b) => Math.min(b, Math.max(a, Number(n) || 0))
const markdown = value => esc(value).split('\n').map(line => {
  if (/^###? /.test(line)) return `<strong class="note-heading">${line.replace(/^###? /,'')}</strong>`
  if (/^[-*] /.test(line)) return `<span class="note-bullet">• ${line.slice(2)}</span>`
  return line.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>')
}).join('<br>')
const download = async (name, text, mime = 'text/plain;charset=utf-8') => {
  const blob = new Blob([text], { type: mime })
  try {
    const { Capacitor } = await import('@capacitor/core')
    if (Capacitor.isNativePlatform()) {
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let binary = ''; for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
      const saved = await Filesystem.writeFile({ path: name, data: btoa(binary), directory: Directory.Cache })
      await Share.share({ title: name, text: 'Reading Tracker export', url: saved.uri, dialogTitle: 'Save or share your reading data' })
      return
    }
  } catch (error) { if (error?.message?.includes('cancel')) return }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1200)
}

function freshState() {
  return { version: 1, books: [], sessions: [], notes: [], quotes: [], collections: [], flashcards: [], dailyMoods: [], libraryCards: [], conditionLogs: [], streakFreezes: [], monthlyPageGoal: 300, toolPrefs: { fontScale: 100, density: 'comfortable', reduceMotion: false }, buddyName: 'Page', buddyAvatar: '📚', weeklyGoal: 150, yearlyGoal: 24, yearlyPageGoal: 3650, challenge: null, readingDays: [0,1,2,3,4,5,6], reminderTime: '', accent: 'amber', weekStartsOn: 1 }
}
function normalize(data) {
  const base = freshState()
  const value = data && typeof data === 'object' ? data : {}
  return {
    ...base, ...value,
    books: Array.isArray(value.books) ? value.books.map(b => ({ id: uid(), currentPage: 0, totalPages: 0, status: 'planning', tags: [], favorite: false, rating: 0, notes: [], quotes: [], ...b })) : [],
    sessions: Array.isArray(value.sessions) ? value.sessions.map(session => ({ id: uid(), ...session })) : [],
    notes: Array.isArray(value.notes) ? value.notes : [],
    quotes: Array.isArray(value.quotes) ? value.quotes : [],
    collections: Array.isArray(value.collections) ? value.collections : [],
    flashcards: Array.isArray(value.flashcards) ? value.flashcards : [],
    dailyMoods: Array.isArray(value.dailyMoods) ? value.dailyMoods : [],
    libraryCards: Array.isArray(value.libraryCards) ? value.libraryCards : [],
    conditionLogs: Array.isArray(value.conditionLogs) ? value.conditionLogs : [],
    streakFreezes: Array.isArray(value.streakFreezes) ? value.streakFreezes : [],
    toolPrefs: { ...base.toolPrefs, ...(value.toolPrefs || {}) },
    accent: value.accent === 'teal' ? 'teal' : 'amber',
    readingDays: Array.isArray(value.readingDays) ? value.readingDays : base.readingDays,
  }
}
function readStored(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function loadState() {
  const primary = readStored(STORE_KEY) || readStored(LEGACY_KEY)
  const previous = readStored(BACKUP_KEY)
  if (!primary) {
    if (previous) {
      try { return { state: normalize(JSON.parse(previous)), recovery: null } } catch { /* fall through */ }
    }
    return { state: freshState(), recovery: null }
  }
  try {
    const parsed = JSON.parse(primary)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('The saved library is not an object.')
    if (['books','sessions','notes','quotes'].some(key => key in parsed && !Array.isArray(parsed[key]))) throw new Error('The saved library has an invalid list structure.')
    return { state: normalize(parsed), recovery: null }
  } catch (error) {
    // Keep the unreadable payload before the app writes anything over it.
    try { if (!readStored(CORRUPT_KEY)) localStorage.setItem(CORRUPT_KEY, primary) } catch { /* memory copy below */ }
    if (previous) {
      try {
        const parsed = JSON.parse(previous)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return { state: normalize(parsed), recovery: { raw: primary, restored: true, message: String(error?.message || error) } }
        }
      } catch { /* fall through to an empty, protected library */ }
    }
    return { state: freshState(), recovery: { raw: primary, restored: false, message: String(error?.message || error) } }
  }
}
const bookName = (state, id) => state.books.find(b => b.id === id)?.title || 'Removed book'
const titleSort = (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
const progress = b => b.totalPages > 0 ? Math.round(clamp(b.currentPage / b.totalPages, 0, 1) * 100) : 0
const dateLabel = iso => fmtDayMonth(iso)

export function startReadingTracker(root) {
  if (!root) return
  const loaded = loadState()
  const state = loaded.state
  // Rotating copies of the library as it was before a save replaces it.
  const snapshots = createSnapshotKeeper({
    appId: 'reading-tracker',
    // Widget settings and a theme are not a library; there is nothing to put back.
    hasData: data => Boolean(data[STORE_KEY]),
    describe: data => {
      try {
        const books = JSON.parse(data[STORE_KEY])?.books
        return Array.isArray(books) ? `${books.length} book${books.length === 1 ? '' : 's'}` : ''
      } catch { return '' }
    },
  })
  let recovery = loaded.recovery
  let storageError = false
  let view = 'home', month = (() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() } })()
  let selectedDate = todayISO(), query = '', filter = 'all', collectionFilter = '', sort = 'recent', activeBook = '', activeQuoteId = '', activeSessionId = '', editingBookId = '', recallRevealed = false, timerBook = '', timerStart = 0, elapsed = 0, timerInterval = 0, bookDraft = null, matchSource = '', cameraStream = null, cameraFrame = 0, cameraDetector = null
  let notice = '', noticeHandle = 0, importingFile = null, goodreadsFile = null, modal = '', reminderTick = 0, timerPreset = 25, timerGoal = 25 * 60, timerBreak = false, timerComplete = false, revealedCard = '', coverOcrWorker = null, coverGuessMode = false

  const today = () => todayISO()
  const persist = async () => {
    try {
      const serialized = JSON.stringify(state)
      const previous = readStored(STORE_KEY)
      if (previous && previous !== serialized) {
        // Only rotate a readable snapshot into the recovery slot. A corrupt
        // payload must never replace a good previous backup.
        try {
          const parsed = JSON.parse(previous)
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) localStorage.setItem(BACKUP_KEY, previous)
        } catch { /* keep the existing backup */ }
      }
      // Keep the state this write is about to replace, so a bad save stays undoable.
      snapshots.snapshot()
      localStorage.setItem(STORE_KEY, serialized)
      storageError = false
    } catch {
      storageError = true
      toast('Could not save: device storage is full or unavailable. Download a backup now.', 7000)
    }
    await syncWidget()
  }
  const toast = (message, duration = 2600) => {
    notice = message; renderToast()
    clearTimeout(noticeHandle); noticeHandle = setTimeout(() => { notice = ''; renderToast() }, duration)
  }
  const logSession = async ({ bookId, pages = 0, minutes = 0, memo = '', date = today(), words = 0, chapter = '', place = '', ritual = '', mood = '', focus = 0 }) => {
    const book = state.books.find(b => b.id === bookId)
    pages = Math.max(0, Math.floor(Number(pages) || 0)); minutes = Math.max(0, Math.floor(Number(minutes) || 0))
    if (!book || (!pages && !minutes)) return toast('Choose a book and add pages or minutes.')
    const before = book.currentPage
    book.currentPage = Math.min(book.totalPages || Number.MAX_SAFE_INTEGER, before + pages)
    book.lastReadAt = date
    if (book.status === 'planning' || book.status === 'paused') book.status = 'reading'
    if (book.totalPages && book.currentPage >= book.totalPages) { book.currentPage = book.totalPages; book.status = 'finished'; book.finishedAt ||= date }
    if (book.plan) book.plan = reschedulePlan(book.plan, today(), book.currentPage)
    state.sessions.push({ id: uid(), bookId, date, pages: book.currentPage - before, minutes, words: Math.max(0, Math.floor(Number(words)||0)), chapter: String(chapter).slice(0,80), place: String(place).slice(0,60), ritual: String(ritual).slice(0,60), mood: String(mood).slice(0,40), focus: clamp(focus,0,5), memo: String(memo).slice(0, 500), source: 'manual' })
    await persist(); render(); toast('Reading saved. Nice work.')
  }
  const adjustBookProgress = (book, delta, date = today()) => {
    if (!book || !delta) return
    const total = Number(book.totalPages) || 0
    book.currentPage = Math.max(0, Math.min(total || Number.MAX_SAFE_INTEGER, (Number(book.currentPage) || 0) + delta))
    if (total && book.currentPage >= total) {
      book.status = 'finished'
      book.finishedAt ||= date
    } else if (book.status === 'finished') {
      book.status = 'reading'
      book.finishedAt = ''
    }
    if (!book.lastReadAt || date >= book.lastReadAt) book.lastReadAt = date
    if (book.plan) book.plan = reschedulePlan(book.plan, today(), book.currentPage)
  }
  const syncWidget = async () => {
    try {
      const { registerPlugin, Capacitor } = await import('@capacitor/core')
      if (!Capacitor.isNativePlatform()) return
      const ReadingWidget = registerPlugin('ReadingWidget')
      const book = [...state.books].filter(b => b.status === 'reading').sort((a,b) => String(b.lastReadAt || '').localeCompare(String(a.lastReadAt || '')))[0] || [...state.books].filter(b => b.status === 'planning').sort(titleSort)[0]
      const dates = readingDates(state.sessions), streak = computeStreaks(dates, today())
      await ReadingWidget.update({ title: book?.title || 'Choose your next book', author: book?.author || '', progress: book ? progress(book) : 0, currentPage: book?.currentPage || 0, totalPages: book?.totalPages || 0, streak: streak.current, buddyName: state.buddyName, buddyAvatar: state.buddyAvatar })
    } catch { /* The widget bridge is available in the Android build only. */ }
  }

  const booksForList = () => {
    let list = [...state.books]
    if (query.trim()) { const q = query.toLocaleLowerCase(); list = list.filter(b => [b.title,b.author,b.genre,b.publisher,b.edition,b.isbn,b.series,b.collection,...(b.tags || [])].join(' ').toLocaleLowerCase().includes(q)) }
    if (collectionFilter) list = list.filter(b => b.collection === collectionFilter)
    if (filter === 'favorites') list = list.filter(b => b.favorite)
    else if (filter !== 'all') list = list.filter(b => b.status === filter)
    const sorts = {
      recent: (a,b) => String(b.lastReadAt || b.createdAt || '').localeCompare(String(a.lastReadAt || a.createdAt || '')),
      title: titleSort, progress: (a,b) => progress(b) - progress(a), pages: (a,b) => b.totalPages - a.totalPages,
      rating: (a,b) => (b.rating || 0) - (a.rating || 0),
      priority: (a,b) => (Number(b.priorityRank)||0) - (Number(a.priorityRank)||0) || titleSort(a,b),
      publisher: (a,b) => String(a.publisher||'').localeCompare(String(b.publisher||'')) || titleSort(a,b),
    }
    return list.sort(sorts[sort] || sorts.recent)
  }

  const statusTag = s => `<span class="tag tag--${esc(s)}">${esc((STATUSES.find(x => x[0] === s) || [s,s])[1])}</span>`
  const progressBar = (b, compact = false) => `<div class="progress-track ${compact ? 'progress-track--thin' : ''}" role="progressbar" aria-valuenow="${progress(b)}" aria-valuemin="0" aria-valuemax="100"><span style="width:${progress(b)}%"></span></div>`
  const bookCard = b => `<article class="book-card"><div class="book-cover" aria-hidden="true">${b.coverUrl?`<img class="book-cover__image" src="${esc(b.coverUrl)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:`<span>${esc((b.title || 'B').slice(0,1).toLocaleUpperCase())}</span><i>${esc((b.genre || 'READ').slice(0, 9))}</i>`}</div><div class="book-card__main"><div class="book-card__top"><div><button class="text-link book-title" data-action="book-open" data-id="${esc(b.id)}">${esc(b.title)}</button><div class="muted small">${esc(b.author || 'Author not set')}${b.genre ? ` · ${esc(b.genre)}` : ''}${b.format?` · ${esc(b.format)}`:''}</div></div><button class="icon-button" aria-label="${b.favorite ? 'Remove from' : 'Add to'} favorites" data-action="favorite" data-id="${esc(b.id)}">${b.favorite ? '★' : '☆'}</button></div><div class="book-tags">${statusTag(b.status)}${(b.tags || []).slice(0,4).map(t => `<span class="tag">${esc(t)}</span>`).join('')}${b.rating ? `<span class="rating">${'★'.repeat(b.rating)}${'☆'.repeat(5-b.rating)}</span>` : ''}${b.loan?.status==='lent'?`<span class="tag tag--planning">Lent · due ${esc(b.loan.dueDate||'date not set')}</span>`:''}</div>${progressBar(b, true)}<div class="book-progress-copy"><span>${b.currentPage || 0} / ${b.totalPages || '?'} pages</span><b>${b.totalPages ? `${progress(b)}%` : 'Add page count'}</b></div>${b.series?`<div class="muted small">${esc(b.series)}${b.seriesOrder?` · book ${esc(b.seriesOrder)}`:''}</div>`:''}${b.plan ? `<div class="muted small">Plan · ${esc(b.plan.difficulty)} · ${b.plan.days.length} reading days · due ${esc(dateLabel(b.plan.days.at(-1).date))}</div>` : ''}<div class="book-actions"><button class="button button--soft" data-action="book-open" data-id="${esc(b.id)}">Details</button>${b.status !== 'finished' ? `<button class="button button--primary" data-action="log-open" data-id="${esc(b.id)}">Log reading</button>` : ''}</div></div></article>`

  const totalsNow = () => totals(state)
  const streakNow = () => computeStreaks(new Set([...readingDates(state.sessions), ...state.streakFreezes]), today())
  const activePlanForToday = () => state.books.flatMap(b => b.plan ? b.plan.days.filter(d => d.date === today()).map(d => ({ book: b, day: d })) : [])
  const dailyPages = () => state.sessions.filter(s => s.date === today()).reduce((n,s) => n + s.pages,0)
  const buddy = () => {
    const t = totalsNow(), streak = streakNow(), weekMins = weekMinutes(state.sessions, today(), state.weekStartsOn || 1), level = levelInfo(xpOf(t))
    const hasPlanDone = activePlanForToday().some(x => x.book.currentPage >= x.day.endPage)
    const mood = buddyMood({ streaks: streak, today: today(), planDoneToday: hasPlanDone })
    return { ...level, mood, streak, weekMins, line: buddyLine({ name: state.buddyName, mood, streaks: streak, today: today(), pagesToday: dailyPages(), weekMins, weeklyGoal: state.weeklyGoal }) }
  }

  function homePage() {
    const t = totalsNow(), streak = streakNow(), mins = weekMinutes(state.sessions, today(), state.weekStartsOn || 1), finishedYear = finishedInYear(state.books, new Date().getFullYear()).length
    const current = [...state.books].filter(b => b.status === 'reading').sort((a,b) => String(b.lastReadAt || '').localeCompare(String(a.lastReadAt || '')))[0]
    const b = buddy()
    const week = lastDays(state.sessions, today(), 7), max = Math.max(1, ...week.map(d => d.minutes))
    const plans = activePlanForToday()
    return `<section class="welcome-row"><div><p class="eyebrow">YOUR QUIET LITTLE LIBRARY</p><h2>Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}.</h2><p class="muted">One page is a good place to begin.</p></div><button class="button button--primary" data-action="add-book">＋ Add a book</button></section>
    <section class="stats-grid"><article class="stat-card"><span>Pages read</span><strong>${t.pages.toLocaleString()}</strong><small>all time</small></article><article class="stat-card"><span>Reading time</span><strong>${Math.floor(t.minutes/60)}<small>h</small> ${t.minutes%60}<small>m</small></strong><small>${t.sessions} sessions</small></article><article class="stat-card"><span>Current streak</span><strong>🔥 ${streak.current}</strong><small>longest ${streak.longest} days</small></article><article class="stat-card"><span>Finished this year</span><strong>${finishedYear}<small> / ${state.yearlyGoal}</small></strong><small>${t.finished} finished overall</small></article></section>
    <div class="home-grid"><section class="panel"><div class="panel-heading"><div><p class="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h3>On your nightstand</h3></div><span class="actions"><button class="text-link" data-action="pick-next">Pick for me</button><button class="text-link" data-view="library">Your library →</button></span></div>${current ? `<div class="featured-book"><div class="featured-book__cover">${esc(current.title.slice(0,1).toUpperCase())}</div><div class="featured-book__info"><h4>${esc(current.title)}</h4><p class="muted">${esc(current.author || 'Author not set')}</p>${progressBar(current)}<div class="book-progress-copy"><span>Page ${current.currentPage} of ${current.totalPages || '—'}</span><b>${progress(current)}%</b></div>${current.plan ? (()=>{const target=currentTarget(current.plan,current.currentPage,today());return target && target.kind!=='done' ? `<div class="today-target">Today’s gentle goal <strong>pages ${target.from}–${target.to}</strong> <span>(${target.pages} ${target.pages===1?'page':'pages'})</span></div>`:''})() : `<button class="text-link" data-action="plan-open" data-id="${esc(current.id)}">Make a reading plan →</button>`}<button class="button button--primary" data-action="log-open" data-id="${esc(current.id)}">Log a session</button></div></div>` : `<div class="empty-state"><span>☕</span><p>Your next good read belongs here.</p><button class="button button--primary" data-action="add-book">Add your first book</button></div>`}</section>
    <section class="panel buddy-mini"><p class="eyebrow">YOUR READING BUDDY</p><div class="buddy-art buddy-art--${esc(b.mood)}">${esc(state.buddyAvatar)}</div><div><h3>${esc(state.buddyName)} <span class="muted small">· ${esc(b.mood)}</span></h3><p class="muted">${esc(b.line)}</p><div class="level-line"><span>Level ${b.level} · ${esc(b.title)}</span><span>${b.xp} XP</span></div><div class="progress-track progress-track--thin"><span style="width:${Math.round(b.progress*100)}%"></span></div><button class="text-link" data-view="buddy">Spend time together →</button></div></section>
    <section class="panel"><div class="panel-heading"><div><p class="eyebrow">A LITTLE RHYTHM</p><h3>This week</h3></div><span class="muted">${mins} / ${state.weeklyGoal} min</span></div><div class="week-chart" aria-label="Reading minutes over the last seven days">${week.map(d=>`<div class="week-chart__day" title="${esc(fmtLong(d.date))}: ${d.minutes} minutes"><span class="week-chart__bar ${d.date===today()?'week-chart__bar--today':''}" style="height:${Math.max(4,Math.round(d.minutes/max*100))}%"></span><small>${new Intl.DateTimeFormat('en-IN',{weekday:'narrow'}).format(parseISO(d.date))}</small></div>`).join('')}</div><div class="goal-copy"><span>Weekly time goal</span><b>${Math.min(100,Math.round(mins/Math.max(1,state.weeklyGoal)*100))}%</b></div>${progressBar({currentPage:mins,totalPages:state.weeklyGoal})}<button class="text-link" data-view="settings">Adjust goals →</button></section>
    <section class="panel today-panel"><div class="panel-heading"><div><p class="eyebrow">ON THE PAGE TODAY</p><h3>Your reading plan</h3></div><button class="text-link" data-view="calendar">Calendar →</button></div>${plans.length ? plans.map(({book,day})=>`<div class="plan-task"><span class="plan-task__date">${statusIcon(dayStatus(day,book.currentPage,today()))}</span><div><strong>${esc(book.title)}</strong><p class="muted small">Pages ${day.startPage}–${day.endPage} · ${day.pages} pages</p></div><button class="button button--soft" data-action="read-plan" data-id="${esc(book.id)}" data-end="${day.endPage}">Read goal</button></div>`).join('') : `<div class="empty-inline"><span>🌿</span><p>No pages scheduled today. You can make a plan from any book.</p></div>`}</section></div>`
  }

  const statusIcon = s => s === 'done' ? '✓' : s === 'missed' ? '·' : s === 'today' || s === 'partial' ? '◉' : '○'
  function libraryPage() {
    const list = booksForList()
    return `<section class="page-intro"><div><p class="eyebrow">YOUR PERSONAL SHELVES</p><h2>Book library</h2><p class="muted">A place for books in progress, on hold, and still ahead.</p></div><button class="button button--primary" data-action="add-book">＋ Add a book</button></section><section class="panel"><div class="filter-row"><label class="searchbox"><span>⌕</span><input id="book-search" value="${esc(query)}" placeholder="Search title, author, publisher, ISBN, series, shelf…" aria-label="Search books"></label><select id="book-collection-filter" aria-label="Filter by collection"><option value="">All collections</option>${state.collections.map(name=>`<option value="${esc(name)}" ${collectionFilter===name?'selected':''}>${esc(name)}</option>`).join('')}</select><select id="book-filter" aria-label="Filter books"><option value="all" ${filter==='all'?'selected':''}>All books</option>${STATUSES.map(([v,l])=>`<option value="${v}" ${filter===v?'selected':''}>${l}</option>`).join('')}<option value="favorites" ${filter==='favorites'?'selected':''}>Favorites</option></select><select id="book-sort" aria-label="Sort books"><option value="recent" ${sort==='recent'?'selected':''}>Recently read</option><option value="title" ${sort==='title'?'selected':''}>Title</option><option value="progress" ${sort==='progress'?'selected':''}>Progress</option><option value="pages" ${sort==='pages'?'selected':''}>Page count</option><option value="rating" ${sort==='rating'?'selected':''}>Rating</option><option value="priority" ${sort==='priority'?'selected':''}>Priority</option><option value="publisher" ${sort==='publisher'?'selected':''}>Publisher</option></select></div>${list.length ? `<div class="book-list">${list.map(bookCard).join('')}</div>` : `<div class="empty-state"><span>📖</span><p>${state.books.length?'No books match those filters.':'Your shelves are waiting for a first book.'}</p>${state.books.length?'':`<button class="button button--primary" data-action="add-book">Add a book</button>`}</div>`}</section>`
  }

  function calendarPage() {
    const weeks = monthGrid(month.year, month.month)
    const cells = weeks.flat().map(date => {
      const inMonth = parseISO(date).getMonth() === month.month
      const sessions = state.sessions.filter(s => s.date === date)
      const plans = state.books.flatMap(book => book.plan ? book.plan.days.filter(d => d.date===date).map(d=>({book,day:d})) : [])
      const completed = plans.some(({book,day})=>book.currentPage>=day.endPage)
      const selected = selectedDate===date
      return `<button class="calendar-cell ${inMonth?'':'calendar-cell--outside'} ${selected?'calendar-cell--selected':''} ${sessions.length||plans.length?'calendar-cell--active':''} ${completed?'calendar-cell--done':''}" data-action="select-date" data-date="${date}" aria-label="${esc(fmtLong(date))}${plans.length?`, ${plans.length} planned readings`:''}${sessions.length?`, ${sessions.length} sessions`:''}"><span>${parseISO(date).getDate()}</span>${sessions.length?'<i class="calendar-dot calendar-dot--session"></i>':''}${plans.length?'<i class="calendar-dot"></i>':''}</button>`
    }).join('')
    const tasks = state.books.flatMap(book => book.plan ? book.plan.days.filter(d=>d.date===selectedDate).map(day=>({book,day})) : [])
    const sessions = state.sessions.filter(s=>s.date===selectedDate)
    return `<section class="page-intro"><div><p class="eyebrow">YOUR NEXT FEW PAGES, MAPPED OUT</p><h2>Reading calendar</h2><p class="muted">Plans, sessions, and gentle little milestones in one place.</p></div><button class="button button--soft" data-action="add-book">＋ Plan a book</button></section><section class="calendar-layout"><div class="panel"><div class="calendar-top"><button class="icon-button" data-action="month-prev" aria-label="Previous month">‹</button><h3>${esc(fmtMonthYear(month.year,month.month))}</h3><button class="icon-button" data-action="month-next" aria-label="Next month">›</button><button class="text-link calendar-today" data-action="month-today">Today</button></div><div class="calendar-grid calendar-grid--labels">${DAYS.map(d=>`<span>${d}</span>`).join('')}</div><div class="calendar-grid">${cells}</div><div class="calendar-legend"><span><i class="calendar-dot"></i> Planned</span><span><i class="calendar-dot calendar-dot--session"></i> Read</span><span>✓ Goal complete</span></div></div><div class="panel day-agenda"><p class="eyebrow">${esc(fmtLong(selectedDate).toUpperCase())}</p><h3>For this day</h3>${tasks.length?tasks.map(({book,day})=>{const s=dayStatus(day,book.currentPage,selectedDate);return `<div class="agenda-item"><span class="agenda-check">${statusIcon(s)}</span><div class="agenda-item__body"><strong>${esc(book.title)}</strong><span class="muted">Pages ${day.startPage}–${day.endPage} · ${day.pages} pages</span></div>${book.currentPage<day.endPage?`<button class="button button--soft" data-action="read-plan" data-id="${esc(book.id)}" data-end="${day.endPage}">Read</button>`:`<span class="done-label">Done</span>`}</div>`}).join(''):`<div class="empty-inline"><span>☕</span><p>No reading plan on this date.</p></div>`}${sessions.length?`<hr class="divider"><h4>Sessions</h4>${sessions.map(s=>`<div class="agenda-session"><strong>${esc(bookName(state,s.bookId))}</strong><span class="session-meta"><span>${s.pages} pages · ${s.minutes} min</span><button class="text-link" data-action="session-edit" data-id="${esc(s.id)}">Edit</button></span>${s.memo?`<p>${esc(s.memo)}</p>`:''}</div>`).join('')}`:''}</div></section><section class="panel plans-overview"><div class="panel-heading"><div><p class="eyebrow">THE ROAD AHEAD</p><h3>Active reading plans</h3></div><button class="text-link" data-view="library">Manage books →</button></div>${state.books.filter(b=>b.plan&&b.status!=='finished').length?state.books.filter(b=>b.plan&&b.status!=='finished').map(b=>{const next=currentTarget(b.plan,b.currentPage,today());return `<div class="plan-overview-row"><div><strong>${esc(b.title)}</strong><p class="muted">${next?.kind==='done'?'Finished':`${next?.pages||0} pages next`} · ${b.plan.days.length} plan days</p></div>${progressBar(b,true)}<span>${progress(b)}%</span><button class="text-link" data-action="book-open" data-id="${esc(b.id)}">View →</button></div>`}).join(''):`<p class="muted">Create a plan from a book to see its day-by-day reading map here.</p>`}</section>`
  }

  function timerPage() {
    const active=state.books.filter(b=>b.status==='reading'||b.status==='planning')
    const elapsedNow=elapsed+(timerStart?Math.floor((Date.now()-timerStart)/1000):0)
    const shownSeconds=timerGoal?Math.max(0,timerGoal-elapsedNow):elapsedNow
    const hh=String(Math.floor(shownSeconds/3600)).padStart(2,'0'),mm=String(Math.floor(shownSeconds%3600/60)).padStart(2,'0'),ss=String(shownSeconds%60).padStart(2,'0')
    const todaySessions=state.sessions.filter(s=>s.date===today())
    const controls=timerBreak
      ? `${timerStart?'<button class="button button--primary" data-action="timer-pause">Pause break</button>':'<button class="button button--primary" data-action="timer-break-resume">Resume break</button>'}<button class="button button--soft" data-action="timer-finish">End break</button>`
      : timerStart
        ? '<button class="button button--primary" data-action="timer-pause">Pause</button><button class="button button--soft" data-action="timer-finish">Finish session</button>'
        : elapsed
          ? `${timerComplete?'':'<button class="button button--primary" data-action="timer-resume">Resume</button>'}<button class="button button--soft" data-action="timer-finish">Save session</button><button class="text-link" data-action="timer-reset">Start over</button>`
          : `<button class="button button--primary" data-action="timer-start" ${active.length?'':'disabled'}>Start ${timerPreset?`${timerPreset}-minute focus`:'stopwatch'}</button><button class="button button--soft" data-action="timer-break-start">5-minute break</button>`
    return `<section class="page-intro"><div><p class="eyebrow">A LITTLE TIME FOR YOURSELF</p><h2>Reading timer</h2><p class="muted">Choose a focus block, take a short break, or use the open stopwatch.</p></div></section><div class="timer-layout"><section class="panel timer-card"><label class="field"><span>What are you reading?</span><select id="timer-book">${active.length?active.map(b=>`<option value="${esc(b.id)}" ${timerBook===b.id?'selected':''}>${esc(b.title)}</option>`).join(''):`<option value="">Add a book first</option>`}</select></label><div class="timer-clock" id="timer-clock">${hh}:${mm}:${ss}</div><div class="timer-book-note">${timerBreak?'A quiet five-minute break':timerBook?esc(bookName(state,timerBook)):'Your reading break starts here'}</div>${!timerBreak&&!timerStart&&!elapsed?`<div class="timer-presets" aria-label="Focus timer length">${[0,15,25,45].map(n=>`<button class="button ${timerPreset===n?'button--primary':'button--quiet'}" data-action="timer-preset" data-minutes="${n}">${n?`${n} minutes`:'Stopwatch'}</button>`).join('')}</div>`:''}<div class="timer-controls">${controls}</div><p class="muted small">Focus presets count down and the open stopwatch counts up. If a countdown finishes, you can save the session. Timers stop when this app is closed.</p></section><section class="panel"><p class="eyebrow">A SMALL ACCOUNTING OF TODAY</p><h3>Today’s reading</h3><div class="stats-inline"><div><strong>${todaySessions.reduce((n,s)=>n+s.minutes,0)}</strong><span>minutes</span></div><div><strong>${todaySessions.reduce((n,s)=>n+s.pages,0)}</strong><span>pages</span></div><div><strong>${todaySessions.length}</strong><span>sessions</span></div></div>${todaySessions.length?todaySessions.map(s=>`<div class="session-row"><span>${esc(bookName(state,s.bookId))}</span><span class="session-meta"><b>${s.pages} pages · ${s.minutes} min</b><button class="text-link" data-action="session-edit" data-id="${esc(s.id)}">Edit</button></span>${s.mood?`<small>${esc(s.mood)} · focus ${s.focus||'—'}/5</small>`:''}${s.memo?`<small>${esc(s.memo)}</small>`:''}</div>`).join(''):`<p class="muted">Your completed reading sessions will appear here.</p>`}</section></div>`
  }
  function notesPage() {
    const notes=[...state.notes].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))
    const quotes=[...state.quotes].sort((a,b)=>Number(b.favorite)-Number(a.favorite)||String(b.createdAt).localeCompare(String(a.createdAt)))
    return `<section class="page-intro"><div><p class="eyebrow">KEEP THE LINES THAT STAY WITH YOU</p><h2>Notes & highlights</h2><p class="muted">Private notes, small thoughts, and favorite passages.</p></div><div class="button-row"><button class="button button--quiet" data-action="recall-start" ${quotes.length?'':'disabled'}>Practice recall</button><button class="button button--soft" data-action="note-open">＋ Note</button><button class="button button--primary" data-action="quote-open">＋ Highlight</button></div></section><div class="notes-grid"><section class="panel"><div class="panel-heading"><div><p class="eyebrow">YOUR MARGINALIA</p><h3>Reading notes <span class="count-pill">${notes.length}</span></h3></div></div>${notes.length?notes.map(n=>`<article class="note-card"><div><strong>${esc(bookName(state,n.bookId))}</strong><span class="muted">${n.chapter?` · ${esc(n.chapter)}`:''}${n.page?` · page ${n.page}`:''} · ${esc(dateLabel((n.createdAt||today()).slice(0,10)))}</span></div><p>${markdown(n.text)}</p><button class="text-link danger-link" data-action="note-delete" data-id="${esc(n.id)}">Remove note</button></article>`).join(''):`<div class="empty-inline"><span>✎</span><p>Save a thought while it’s fresh.</p></div>`}</section><section class="panel"><div class="panel-heading"><div><p class="eyebrow">WORDS WORTH KEEPING</p><h3>Highlights <span class="count-pill">${quotes.length}</span></h3></div></div>${quotes.length?quotes.map(q=>`<article class="quote-card"><button class="icon-button quote-fav" aria-label="${q.favorite?'Unfavorite':'Favorite'} highlight" data-action="quote-favorite" data-id="${esc(q.id)}">${q.favorite?'★':'☆'}</button><blockquote>${esc(q.text)}</blockquote><div class="quote-meta"><span>${esc(bookName(state,q.bookId))}${q.chapter?` · ${esc(q.chapter)}`:''}${q.page?` · p. ${q.page}`:''}</span><span class="quote-actions"><button class="text-link" data-action="share-quote" data-id="${esc(q.id)}">Card</button><button class="text-link danger-link" data-action="quote-delete" data-id="${esc(q.id)}">Remove</button></span></div>${q.tags?.length?`<div class="book-tags">${q.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>`:''}${q.comment?`<p class="muted">${esc(q.comment)}</p>`:''}</article>`).join(''):`<div class="empty-inline"><span>❝</span><p>Keep a sentence that made you stop.</p></div>`}</section></div>`
  }

  function buddyPage() {
    const b=buddy(), t=totalsNow(), year=finishedInYear(state.books,new Date().getFullYear()).length
    return `<section class="page-intro"><div><p class="eyebrow">A COMPANION FOR YOUR QUIET TIME</p><h2>Your reading buddy</h2><p class="muted">A small friend who grows with your reading. No streak shaming, ever.</p></div></section><section class="buddy-page panel"><div class="buddy-stage buddy-art--${esc(b.mood)}"><div class="buddy-spark buddy-spark--one">✦</div><div class="buddy-spark buddy-spark--two">·</div><div class="buddy-character" aria-label="${esc(state.buddyName)}, your reading buddy">${esc(state.buddyAvatar)}</div><div class="buddy-shadow"></div><div class="buddy-speech"><span>${esc(state.buddyName)} says</span><p>${esc(b.line)}</p></div></div><div class="buddy-settings"><div><p class="eyebrow">LEVEL ${b.level} · ${esc(b.title.toUpperCase())}</p><h3>${esc(state.buddyName)}</h3><p class="muted">${b.xp} points from your own reading. ${t.pages} pages, ${t.minutes} minutes, and ${t.finished} finished books.</p>${progressBar({currentPage:b.xp-b.floorXp,totalPages:b.nextXp-b.floorXp})}<div class="level-line"><span>${b.xp-b.floorXp} / ${b.nextXp-b.floorXp} XP</span><span>mood: ${esc(b.mood)}</span></div></div><label class="field"><span>Buddy’s name</span><input id="buddy-name" maxlength="24" value="${esc(state.buddyName)}" placeholder="Give your buddy a name"></label><div class="field"><span>Choose a look</span><div class="avatar-picker">${AVATARS.map(a=>`<button class="avatar-choice ${state.buddyAvatar===a?'avatar-choice--active':''}" data-action="avatar" data-avatar="${a}" aria-label="Choose ${a}">${a}</button>`).join('')}</div></div><div class="goal-buddy"><div><span>Books finished this year</span><b>${year} / ${state.yearlyGoal}</b></div>${progressBar({currentPage:year,totalPages:state.yearlyGoal})}</div><div class="widget-help"><p class="eyebrow">ANDROID HOME-SCREEN WIDGET</p><p>After installing the Android app, long-press an empty spot on your home screen, open <b>Widgets</b>, then add <b>Reading Tracker</b>. It shows your current book, pages, streak, and buddy.</p><span class="muted small">The widget refreshes when you use the app. It contains only this reading summary; your notes and full library stay inside the app.</span></div></div></section>`
  }

  function insightsPage() {
    const currentYear=String(new Date().getFullYear()), yearSessions=state.sessions.filter(s=>String(s.date).startsWith(currentYear))
    const pageYear=yearSessions.reduce((n,s)=>n+s.pages,0), minuteYear=yearSessions.reduce((n,s)=>n+s.minutes,0), wordTotal=state.sessions.reduce((n,s)=>n+(Number(s.words)||0),0), minuteTotal=state.sessions.reduce((n,s)=>n+(Number(s.minutes)||0),0)
    const yearStart=`${currentYear}-01-01`,daysPassed=Math.max(1,Math.floor((Date.now()-new Date(`${yearStart}T00:00:00`).getTime())/86400000)+1),catchup=Math.max(0,Math.ceil((state.yearlyPageGoal-pageYear)/Math.max(1,366-daysPassed)))
    const months=Array.from({length:12},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-11+i);const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;const sessions=state.sessions.filter(s=>String(s.date).startsWith(key));return{key,label:d.toLocaleDateString('en-IN',{month:'short'}),pages:sessions.reduce((n,s)=>n+s.pages,0),minutes:sessions.reduce((n,s)=>n+s.minutes,0),finished:state.books.filter(b=>String(b.finishedAt||'').startsWith(key)).length}})
    const maxPages=Math.max(1,...months.map(m=>m.pages)),genres=new Map()
    for(const s of state.sessions){const b=state.books.find(x=>x.id===s.bookId);if(!b||!b.genre)continue;const row=genres.get(b.genre)||{pages:0,minutes:0,words:0};row.pages+=s.pages;row.minutes+=s.minutes;row.words+=Number(s.words)||0;genres.set(b.genre,row)}
    const speedRows=[...genres.entries()].map(([name,x])=>({name,...x,wpm:x.minutes?Math.round(x.words/x.minutes):0,ppm:x.minutes?Math.round(x.pages/x.minutes*60):0})).sort((a,b)=>b.pages-a.pages)
    const weekStart=addDays(today(),-6),recent=state.sessions.filter(s=>s.date>=weekStart&&s.date<=today()),pace=recent.reduce((n,s)=>n+s.pages,0)/7
    const projections=state.books.filter(b=>b.status==='reading'&&b.totalPages>b.currentPage).map(b=>{const days=pace>0?Math.ceil((b.totalPages-b.currentPage)/pace):0;return{book:b,days,due:days?addDays(today(),days):''}})
    const formatCounts=new Map();for(const b of state.books){const name=b.format||'Print';formatCounts.set(name,(formatCounts.get(name)||0)+1)}
    const spend=state.books.reduce((n,b)=>n+(Number(b.price)||0),0),rituals=new Map();for(const s of state.sessions)if(s.ritual)rituals.set(s.ritual,(rituals.get(s.ritual)||0)+1)
    const lastYearDate=(()=>{const d=parseISO(today());d.setFullYear(d.getFullYear()-1);return toISO(d)})(),memories=[...state.quotes.filter(q=>(q.createdAt||'').slice(0,10)===lastYearDate).map(q=>({type:'highlight',text:q.text,book:bookName(state,q.bookId)})),...state.notes.filter(n=>(n.createdAt||'').slice(0,10)===lastYearDate).map(n=>({type:'note',text:n.text,book:bookName(state,n.bookId)}))]
    const dateSet=readingDates(state.sessions),days30=Array.from({length:30},(_,i)=>addDays(today(),-i)).filter(d=>dateSet.has(d)).length
    const badges=[['First steps',state.sessions.length>=1,'Log your first reading session'],['A shelf of stories',state.books.length>=10,'Add ten books'],['100 pages',totalsNow().pages>=100,'Read 100 pages'],['A week of pages',streakNow().longest>=7,'Build a seven-day streak'],['Book finisher',totalsNow().finished>=1,'Finish a book'],['Quiet hour',totalsNow().minutes>=60,'Read for one hour'],['Word collector',state.quotes.length>=10,'Save ten highlights']]
    const challenge=state.challenge;let challengeProgress=0
    if(challenge){const items=state.sessions.filter(s=>s.date>=challenge.startDate&&s.date<=today());challengeProgress=challenge.metric==='minutes'?items.reduce((n,s)=>n+s.minutes,0):items.reduce((n,s)=>n+s.pages,0)}
    const yearlyFinished=finishedInYear(state.books,new Date().getFullYear()).length
    return `<section class="page-intro"><div><p class="eyebrow">YOUR READING, OVER TIME</p><h2>Reading insights</h2><p class="muted">A private look back at your pace, habits, and favorite shelves.</p></div><button class="button button--soft" data-action="print-report">Print / save as PDF</button></section><section class="stats-grid"><article class="stat-card"><span>This year</span><strong>${pageYear.toLocaleString()}</strong><small>pages read</small></article><article class="stat-card"><span>This year</span><strong>${Math.floor(minuteYear/60)}<small>h</small> ${minuteYear%60}<small>m</small></strong><small>time with books</small></article><article class="stat-card"><span>Average speed</span><strong>${minuteTotal?Math.round(wordTotal/minuteTotal):'—'}</strong><small>words / minute${wordTotal?' · from your word counts':' · add words to a session'}</small></article><article class="stat-card"><span>Reading consistency</span><strong>${days30}<small> / 30</small></strong><small>days read this month</small></article></section><section class="panel"><div class="panel-heading"><div><p class="eyebrow">THE LAST TWELVE MONTHS</p><h3>Your reading by month</h3></div><span class="muted">Pages · minutes · books finished</span></div><div class="history-chart">${months.map(m=>`<div class="history-month" title="${m.key}: ${m.pages} pages, ${m.minutes} minutes, ${m.finished} finished"><div class="history-bars"><i style="height:${Math.max(3,Math.round(m.pages/maxPages*100))}%"></i></div><small>${esc(m.label)}</small><span>${m.pages||''}</span></div>`).join('')}</div></section><div class="insight-grid"><section class="panel"><p class="eyebrow">A REALISTIC PACE ESTIMATE</p><h3>Finish-date projections</h3><p class="muted small">Uses pages logged in the last 7 days ÷ 7. No AI or outside service. Your pace changes as you log more.</p>${projections.length?projections.map(x=>`<div class="projection-row"><div><strong>${esc(x.book.title)}</strong><span class="muted">${x.book.totalPages-x.book.currentPage} pages left</span></div><b>${x.due?esc(fmtDayMonth(x.due)):'Need a recent session'}</b></div>`).join(''):`<p class="muted">No active book needs a finish estimate yet.</p>`}</section><section class="panel"><p class="eyebrow">THE KINDS OF BOOKS YOU READ</p><h3>Genre & reading pace</h3><p class="muted small">Pages per hour needs time in your session logs. WPM appears only for sessions where you enter word counts.</p>${speedRows.length?speedRows.map(x=>`<div class="genre-speed"><div><strong>${esc(x.name)}</strong><span>${x.pages} pages · ${x.minutes} min</span></div><b>${x.ppm?`${x.ppm} pages/hr`:x.wpm?`${x.wpm} WPM`:'—'}</b></div>`).join(''):`<p class="muted">Add genres to books and log reading sessions to build your comparison.</p>`}</section><section class="panel"><p class="eyebrow">ANNUAL CHALLENGE</p><h3>Pages & books in ${currentYear}</h3><div class="goal-line"><span>Books finished</span><b>${yearlyFinished} / ${state.yearlyGoal}</b></div>${progressBar({currentPage:yearlyFinished,totalPages:state.yearlyGoal})}<div class="goal-line"><span>Pages read</span><b>${pageYear.toLocaleString()} / ${state.yearlyPageGoal.toLocaleString()}</b></div>${progressBar({currentPage:pageYear,totalPages:state.yearlyPageGoal})}<p class="muted small">To reach your page goal, the calendar-day average from today is about ${catchup} pages a day.</p></section><section class="panel"><p class="eyebrow">A SMALL COLLECTION OF MILESTONES</p><h3>Reading badges</h3><div class="badge-grid">${badges.map(([name,earned,hint])=>`<div class="badge-item ${earned?'badge-item--earned':''}"><span>${earned?'✦':'○'}</span><div><b>${esc(name)}</b><small>${esc(hint)}</small></div></div>`).join('')}</div></section><section class="panel"><p class="eyebrow">A SMALL LIBRARY BUDGET</p><h3>Formats & book spending</h3><div class="format-list">${[...formatCounts.entries()].map(([name,count])=>`<div><span>${esc(name)}</span><b>${count}</b></div>`).join('')||'<p class="muted">Add books to see format totals.</p>'}</div><div class="goal-line"><span>Recorded purchase cost</span><b>${spend.toFixed(2)}</b></div><p class="muted small">Amounts use your own currency. Prices are stored locally; the app does not track subscriptions or library fees.</p></section><section class="panel"><p class="eyebrow">YOUR READING RITUALS</p><h3>Where the words happen</h3>${[...rituals.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,count])=>`<div class="genre-speed"><div><strong>${esc(name)}</strong><span>sessions</span></div><b>${count}</b></div>`).join('')||'<p class="muted">Add a ritual or place while logging a session to find patterns.</p>'}</section></div>${challenge?`<section class="panel challenge-panel"><p class="eyebrow">YOUR PERSONAL SPRINT</p><h3>${esc(challenge.name)}</h3><div class="goal-line"><span>${challenge.metric==='minutes'?'Minutes':'Pages'} through ${esc(fmtDayMonth(challenge.endDate))}</span><b>${challengeProgress} / ${challenge.target}</b></div>${progressBar({currentPage:challengeProgress,totalPages:challenge.target})}</section>`:''}<section class="panel memory-panel"><p class="eyebrow">YEAR AGO TODAY</p><h3>${esc(fmtLong(lastYearDate))}</h3>${memories.length?memories.map(m=>`<blockquote>“${esc(m.text)}”</blockquote><p class="muted small">${esc(m.type)} · ${esc(m.book)}</p>`).join(''):`<p class="muted">Nothing saved on this date last year. Your past notes and highlights will resurface here when the day comes around.</p>`}</section>`
  }

  function settingsPage() {
    return `<section class="page-intro"><div><p class="eyebrow">YOUR OWN PACE, YOUR OWN PLACE</p><h2>Settings & backups</h2><p class="muted">Personal preferences and ways to keep your reading safe.</p></div></section><div class="settings-grid"><section class="panel"><p class="eyebrow">GENTLE GOALS</p><h3>Set a pace that fits</h3><div class="field-grid"><label class="field"><span>Weekly reading time (minutes)</span><input id="weekly-goal" type="number" min="0" max="10080" value="${clamp(state.weeklyGoal,0,10080)}"></label><label class="field"><span>Books to finish this year</span><input id="yearly-goal" type="number" min="0" max="500" value="${clamp(state.yearlyGoal,0,500)}"></label></div><label class="field"><span>Pages to read this year</span><input id="yearly-page-goal" type="number" min="0" max="1000000" value="${clamp(state.yearlyPageGoal||3650,0,1000000)}"></label><p class="eyebrow settings-subhead">A PERSONAL SPRINT</p><div class="field-grid"><label class="field"><span>Challenge name</span><input id="challenge-name" maxlength="60" value="${esc(state.challenge?.name||'')}" placeholder="Weekend reading sprint"></label><label class="field"><span>Measure</span><select id="challenge-metric"><option value="pages" ${state.challenge?.metric==='pages'?'selected':''}>Pages</option><option value="minutes" ${state.challenge?.metric==='minutes'?'selected':''}>Minutes</option></select></label></div><div class="field-grid"><label class="field"><span>Target</span><input id="challenge-target" type="number" min="1" max="100000" value="${esc(state.challenge?.target||'')}" placeholder="300"></label><label class="field"><span>Finish by</span><input id="challenge-end" type="date" value="${esc(state.challenge?.endDate||'')}" min="${today()}"></label></div><p class="muted small">Leave the challenge name blank to clear your current sprint. Targets update from sessions you log.</p><p class="eyebrow settings-subhead">PLAN DAYS</p><p class="muted small">Choose the days you usually like to read. You can still read any day.</p><div class="weekday-picker">${DAYS.map((d,i)=>`<label><input type="checkbox" data-read-day="${(i+1)%7}" ${state.readingDays.includes((i+1)%7)?'checked':''}><span>${d}</span></label>`).join('')}</div><hr class="divider"><label class="field"><span>Optional reading reminder</span><input id="reminder-time" type="time" value="${esc(state.reminderTime||'')}"></label><p class="muted small">Reminders appear only while the app is open. The app does not run a background alarm when closed. Notification permission is requested when you save a time.</p><div class="button-row"><button class="button button--primary" data-action="save-settings">Save preferences</button><button class="button button--soft" data-action="accent">Change accent</button></div></section>
    <section class="panel"><p class="eyebrow">YOUR DATA STAYS YOURS</p><h3>Back up your shelves</h3><p class="muted">Reading Tracker saves to this device’s app storage. It doesn’t sync to an account or cloud. Local storage is not encrypted by default. Make an encrypted backup if you want to protect your export file.</p><div class="backup-actions"><button class="button button--soft" data-action="backup-plain">Download JSON backup</button><button class="button button--primary" data-action="backup-encrypted">Download encrypted backup</button></div>${readStored(CORRUPT_KEY)?'<button class="text-link" data-action="download-recovery">Download preserved damaged data</button>':''}<label class="field"><span>Restore from JSON backup</span><input id="restore-file" type="file" accept="application/json,.json"></label><label class="field"><span>Backup passphrase, if encrypted</span><input id="restore-pass" type="password" autocomplete="current-password" placeholder="Leave blank for an unencrypted backup"></label><button class="button button--soft" data-action="restore-backup" ${importingFile?'':'disabled'}>Restore selected backup</button><div class="snapshot-block"><p class="eyebrow">AUTOMATIC SNAPSHOTS</p><p class="muted small">Before a change overwrites your library, a copy of what was there is kept on this device, up to five, for as long as there is room to spare. Snapshots are not files: download a backup when you want a copy off this device.</p>${snapshotRows()}</div><hr class="divider"><p class="eyebrow">OPEN IN A SPREADSHEET</p><div class="button-row export-row"><button class="button button--quiet" data-action="csv-books">Books CSV</button><button class="button button--quiet" data-action="csv-sessions">Sessions CSV</button><button class="button button--quiet" data-action="csv-notes">Notes CSV</button><button class="button button--quiet" data-action="csv-quotes">Highlights CSV</button></div><p class="muted small">CSV files aren’t encrypted. Choose where you save and share them.</p></section></div><section class="panel privacy-card"><div class="privacy-mark">◈</div><div><h3>Private by default</h3><p class="muted">Your library, session history, buddy, goals, notes, and highlights are stored on this device. Searching for book details is optional and only sends the title when you press “Find book details.” No account, analytics, ads, or cloud backup.</p></div></section>`
  }

  function toolkitPage() {
    const moodToday=state.dailyMoods.find(x=>x.date===today())||{mood:'steady',energy:'steady'}
    const suggestion=recommendBook(state.books,moodToday.mood,moodToday.energy)
    const digest=weeklyDigest(state.sessions,state.books,today())
    const monthKey=today().slice(0,7),freezesUsed=state.streakFreezes.filter(x=>x.startsWith(monthKey)).length
    const monthPages=state.sessions.filter(x=>String(x.date).startsWith(monthKey)).reduce((n,x)=>n+(Number(x.pages)||0),0)
    const dueCards=state.flashcards.filter(x=>!x.dueDate||x.dueDate<=today()).sort((a,b)=>String(a.dueDate).localeCompare(String(b.dueDate))).slice(0,6)
    const freezable=streakNow().current>0&&!readingDates(state.sessions).has(today())&&freezesUsed===0
    const reminders=[...state.libraryCards.filter(c=>c.renewalDate&&c.renewalDate<=addDays(today(),7)).map(c=>`${c.name} renewal · ${c.renewalDate}`),...state.books.filter(b=>b.loan?.status==='lent'&&b.loan.dueDate&&b.loan.dueDate<=addDays(today(),7)).map(b=>`${b.title} return · ${b.loan.dueDate}`)]
    return `<section class="page-intro"><div><p class="eyebrow">PERSONAL READING TOOLKIT</p><h2>Your reading, your way</h2><p class="muted">Extra planning, review, organization, and comfort tools. Everything stays on this device.</p></div></section><div class="tool-grid">
      <section class="panel"><p class="eyebrow">TODAY’S READING WEATHER</p><h3>How are you feeling?</h3><p class="muted small">This stays private and helps match your energy to a book.</p><div class="field-grid"><label class="field"><span>Mood</span><select id="daily-mood"><option value="steady" ${moodToday.mood==='steady'?'selected':''}>Steady</option><option value="wind-down" ${moodToday.mood==='wind-down'?'selected':''}>Ready to wind down</option><option value="curious" ${moodToday.mood==='curious'?'selected':''}>Curious</option><option value="focused" ${moodToday.mood==='focused'?'selected':''}>Focused</option></select></label><label class="field"><span>Energy</span><select id="daily-energy"><option value="low" ${moodToday.energy==='low'?'selected':''}>Low</option><option value="steady" ${moodToday.energy==='steady'?'selected':''}>Steady</option><option value="high" ${moodToday.energy==='high'?'selected':''}>High</option></select></label></div><button class="button button--soft" data-action="save-mood">Save today’s mood</button><hr class="divider"><p class="eyebrow">A MATCH FOR RIGHT NOW</p>${suggestion?`<div class="tool-reminder"><b>${esc(suggestion.title)}</b><br>${esc(suggestion.author||'Author not set')} · ${esc(suggestion.readingFeel||'balanced')} read</div>`:`<p class="muted small">Add a book and choose its reading feel to get a personal suggestion.</p>`}<p class="muted small">Suggestion uses only your saved books, mood, and energy. No AI request or network lookup.</p></section>
      <section class="panel"><p class="eyebrow">YOUR PERSONAL SHELVES</p><h3>Make a collection</h3><form id="collection-form" class="field-grid"><label class="field"><span>Collection name</span><input name="name" maxlength="32" required placeholder="Read with Maya"></label><div class="tool-submit"><span class="field-label">&nbsp;</span><button class="button button--primary">Create shelf</button></div></form><div class="tool-tags">${state.collections.map(name=>`<span class="tool-tag">${esc(name)} · ${state.books.filter(b=>b.collection===name).length}</span>`).join('')||'<span class="muted small">No custom shelves yet.</span>'}</div><p class="muted small">Assign collections and reading priorities below. Search in Books also matches publisher, edition, ISBN, series, and collection.</p></section>
      <section class="panel"><p class="eyebrow">QUICK PROGRESS</p><h3>Move a bookmark</h3><p class="muted small">Add pages in one tap or correct progress from the percentage in your copy.</p><div class="tool-list">${state.books.filter(b=>b.status!=='finished').slice(0,8).map(b=>`<div><div class="tool-row"><div class="tool-row__book"><strong>${esc(b.title)}</strong><small>${b.currentPage||0} / ${b.totalPages||'—'} pages · ${progress(b)}%</small></div><label class="field"><span>Collection</span><select data-tool="collection" data-id="${esc(b.id)}"><option value="">None</option>${state.collections.map(name=>`<option value="${esc(name)}" ${b.collection===name?'selected':''}>${esc(name)}</option>`).join('')}</select></label><label class="field"><span>Priority</span><select data-tool="priority" data-id="${esc(b.id)}"><option value="0" ${Number(b.priorityRank)===0?'selected':''}>Low</option><option value="1" ${Number(b.priorityRank||1)===1?'selected':''}>Normal</option><option value="2" ${Number(b.priorityRank)===2?'selected':''}>High</option></select></label><label class="field"><span>Reading feel</span><select data-tool="feel" data-id="${esc(b.id)}"><option value="light" ${b.readingFeel==='light'?'selected':''}>Light</option><option value="balanced" ${(!b.readingFeel||b.readingFeel==='balanced')?'selected':''}>Balanced</option><option value="deep" ${b.readingFeel==='deep'?'selected':''}>Deep focus</option></select></label></div><div class="quick-pages">${[5,10,25].map(n=>`<button class="button button--quiet" data-action="quick-page" data-id="${esc(b.id)}" data-pages="${n}">+${n} pages</button>`).join('')}<label class="field condition-control"><span>Copy condition</span><select data-tool="condition" data-id="${esc(b.id)}"><option value="new" ${b.condition==='new'?'selected':''}>New</option><option value="good" ${(!b.condition||b.condition==='good')?'selected':''}>Good</option><option value="fair" ${b.condition==='fair'?'selected':''}>Fair</option><option value="worn" ${b.condition==='worn'?'selected':''}>Worn</option></select></label></div></div>`).join('')||'<p class="muted small">Add a book to use quick progress.</p>'}</div><form id="progress-form" class="field-grid"><label class="field"><span>Set exact percentage</span><select name="bookId" required>${state.books.filter(b=>b.totalPages>0).map(b=>`<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select></label><label class="field"><span>Percent complete</span><input name="percent" type="number" min="0" max="100" required placeholder="45"></label><button class="button button--soft">Update page position</button></form></section>
      <section class="panel"><p class="eyebrow">A WEEK IN READING</p><h3>Your seven-day digest</h3><div class="tool-summary"><div><strong>${digest.pages}</strong><span>pages</span></div><div><strong>${Math.floor(digest.minutes/60)}h ${digest.minutes%60}m</strong><span>reading time</span></div><div><strong>${digest.sessions}</strong><span>sessions</span></div><div><strong>${digest.days}/7</strong><span>days read</span></div></div><p class="muted small">${digest.topBook?`Most pages went to ${esc(digest.topBook)}.`:'Log a session to start your weekly recap.'} No reading history leaves this device.</p><button class="button button--quiet" data-action="export-weekly">Save this recap</button></section>
      <section class="panel"><p class="eyebrow">YOUR OWN PACE</p><h3>Finish-date forecast</h3><p class="muted small">Rolling seven-day pace, calculated separately for each book.</p>${state.books.filter(b=>b.status==='reading'&&b.totalPages>b.currentPage).map(b=>{const forecast=finishForecast(state.sessions,b,today());return `<div class="projection-row"><div><strong>${esc(b.title)}</strong><span class="muted">${forecast.pagesLastWeek} pages this week · ${forecast.pagesPerDay.toFixed(1)} per day</span></div><b>${forecast.date?esc(fmtDayMonth(forecast.date)):'Need more pages'}</b></div>`}).join('')||'<p class="muted small">No active books need a forecast.</p>'}</section>
      <section class="panel"><p class="eyebrow">GENTLE STREAK SAFETY NET</p><h3>Monthly streak freeze</h3><p class="muted">Keep a current streak through one quiet day each month. A freeze preserves the streak but adds no pages or reading time.</p><div class="tool-summary"><div><strong>${streakNow().current}</strong><span>current days</span></div><div><strong>${Math.max(0,1-freezesUsed)}</strong><span>freezes left this month</span></div></div><button class="button button--soft" data-action="use-streak-freeze" ${freezable?'':'disabled'}>${freezesUsed?'Used this month':'Use today’s freeze'}</button></section>
      <section class="panel"><p class="eyebrow">SPACED REVIEW</p><h3>Remember the lines you saved</h3><p class="muted small">Turn highlights into private flashcards. Mark each one again, hard, good, or easy to schedule the next review.</p>${dueCards.map(card=>`<article class="flashcard"><b>${esc(card.front)}</b><small class="muted"> · ${esc(bookName(state,card.bookId))}</small>${revealedCard===card.id?`<p>${esc(card.back)}</p><div class="button-row">${['again','hard','good','easy'].map(r=>`<button class="button button--quiet" data-action="flashcard-rate" data-id="${esc(card.id)}" data-rating="${r}">${r[0].toUpperCase()+r.slice(1)}</button>`).join('')}</div>`:`<button class="text-link" data-action="flashcard-reveal" data-id="${esc(card.id)}">Reveal answer</button>`}</article>`).join('')||'<p class="muted small">Nothing is due. Make cards from your saved highlights below.</p>'}<div class="tool-list">${state.quotes.filter(q=>!state.flashcards.some(c=>c.quoteId===q.id)).slice(0,4).map(q=>`<div class="condition-row"><span>${esc(q.text.slice(0,70))}${q.text.length>70?'…':''}</span><button class="button button--quiet" data-action="flashcard-create" data-id="${esc(q.id)}">Make card</button></div>`).join('')}</div></section>
      <section class="panel"><p class="eyebrow">LIBRARY CARDS & LOANS</p><h3>Renew before the due date</h3><form id="library-card-form"><label class="field"><span>Library / card name</span><input name="name" maxlength="50" required placeholder="City library"></label><div class="field-grid"><label class="field"><span>Card barcode / number (stored locally)</span><input name="number" maxlength="40" placeholder="Optional"></label><label class="field"><span>Renewal date</span><input name="renewalDate" type="date"></label></div><button class="button button--soft">Save library card</button></form>${state.libraryCards.map(c=>`<div class="card-row"><span><b>${esc(c.name)}</b><small class="muted"> · ${c.number?`•••• ${esc(c.number.slice(-4))} · `:''}${c.renewalDate?`renew ${esc(c.renewalDate)}`:'no renewal date'}</small></span><button class="text-link" data-action="library-card-delete" data-id="${esc(c.id)}">Remove</button></div>`).join('')||'<p class="muted small">Card details never leave this device.</p>'}${reminders.length?`<div class="tool-reminder">Due soon: ${reminders.map(esc).join(' · ')}</div>`:''}</section>
      <section class="panel"><p class="eyebrow">YOUR BOOKS, OUT IN THE WORLD</p><h3>Condition notes</h3><form id="condition-form"><div class="field-grid"><label class="field"><span>Book</span><select name="bookId">${state.books.map(b=>`<option value="${esc(b.id)}">${esc(b.title)}</option>`).join('')}</select></label><label class="field"><span>Condition</span><select name="condition"><option>Good</option><option>New</option><option>Fair</option><option>Worn</option><option>Needs repair</option></select></label></div><label class="field"><span>Note</span><input name="note" maxlength="120" placeholder="Bent corner, lent to Sam…"></label><button class="button button--soft">Save condition check</button></form>${state.conditionLogs.slice(-4).reverse().map(x=>`<div class="condition-row"><span>${esc(bookName(state,x.bookId))} · ${esc(x.condition)}${x.note?` · ${esc(x.note)}`:''}</span><small>${esc(x.date)}</small></div>`).join('')||'<p class="muted small">Condition checks build a local history of your physical copies.</p>'}</section>
      <section class="panel"><p class="eyebrow">CALENDAR & KNOWLEDGE EXPORT</p><h3>Take your reading elsewhere</h3><p class="muted small">Calendar plans export as an .ics file. Notes and highlights export as Markdown ready to move into Obsidian or another notes app.</p><div class="button-row"><button class="button button--soft" data-action="export-calendar">Export reading calendar</button><button class="button button--quiet" data-action="export-markdown">Export Markdown archive</button></div></section>
      <section class="panel"><p class="eyebrow">MONTHLY PAGE CHALLENGE</p><h3>${monthPages} / ${state.monthlyPageGoal} pages this month</h3>${progressBar({currentPage:monthPages,totalPages:state.monthlyPageGoal})}<form id="monthly-goal-form" class="field-grid"><label class="field"><span>Monthly page goal</span><input name="goal" type="number" min="0" max="100000" value="${state.monthlyPageGoal}"></label><button class="button button--soft">Save goal</button></form></section>
      <section class="panel"><p class="eyebrow">COMFORT & ACCESSIBILITY</p><h3>Make the tracker fit you</h3><div class="field-grid"><label class="field"><span>Text size</span><select data-pref="fontScale"><option value="90" ${state.toolPrefs.fontScale===90?'selected':''}>Smaller</option><option value="100" ${state.toolPrefs.fontScale===100?'selected':''}>Default</option><option value="115" ${state.toolPrefs.fontScale===115?'selected':''}>Larger</option><option value="125" ${state.toolPrefs.fontScale===125?'selected':''}>Largest</option></select></label><label class="field"><span>Spacing</span><select data-pref="density"><option value="comfortable" ${state.toolPrefs.density==='comfortable'?'selected':''}>Comfortable</option><option value="compact" ${state.toolPrefs.density==='compact'?'selected':''}>Compact</option></select></label><label class="field"><span>Accent</span><select data-pref="accent"><option value="teal" ${state.accent==='teal'?'selected':''}>Teal</option><option value="amber" ${state.accent==='amber'?'selected':''}>Warm gold</option></select></label><label class="field"><span>Reduced motion</span><select data-pref="reduceMotion"><option value="false" ${!state.toolPrefs.reduceMotion?'selected':''}>Off</option><option value="true" ${state.toolPrefs.reduceMotion?'selected':''}>On</option></select></label></div><p class="muted small">The dark CensorisLabs look stays on. These choices affect layout and accent only.</p></section>
    </div>`
  }

  const snapshotWhen = at => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })
  const snapshotSize = bytes => bytes >= 1024 ? `${Math.round(bytes / 1024)} KB` : `${bytes} B`
  const snapshotRows = () => {
    const entries = snapshots.list()
    if (!entries.length) return '<p class="muted small">No snapshots yet. One is kept just before your first change, then at most once a minute.</p>'
    return `<ul class="snapshot-rows">${entries.map(entry => `<li><span>${snapshotWhen(entry.at)} · ${snapshotSize(entry.bytes)}${entry.summary ? ` · ${entry.summary}` : ''}</span><button class="button button--quiet" data-action="restore-snapshot" data-index="${entry.index}">Restore</button></li>`).join('')}</ul>`
  }
  function render() {
    document.documentElement.dataset.theme = 'obsidian'
    document.documentElement.dataset.accent = state.accent || 'amber'
    document.documentElement.dataset.density = state.toolPrefs.density || 'comfortable'
    document.documentElement.dataset.reduceMotion = String(Boolean(state.toolPrefs.reduceMotion))
    document.documentElement.style.setProperty('--app-font-scale', String((Number(state.toolPrefs.fontScale)||100)/100))
    const pages = { home: homePage, library: libraryPage, calendar: calendarPage, timer: timerPage, notes: notesPage, buddy: buddyPage, insights: insightsPage, settings: settingsPage, tools: toolkitPage }
    const recoveryNotice = recovery ? `<section class="recovery-banner" role="alert"><div><strong>${recovery.restored?'Last good snapshot restored':'Saved library could not be read'}</strong><p>${recovery.restored?'The main saved file was unreadable. Your previous readable snapshot is loaded instead, and the unreadable file is preserved on this device.':'The tracker started with an empty library instead of overwriting the unreadable file. It is preserved on this device. Download it before adding new books.'}</p></div><div class="button-row"><button class="button button--soft" data-action="download-recovery">Download unreadable data</button><button class="button button--quiet" data-action="dismiss-recovery">Dismiss</button></div></section>` : ''
    const storageNotice = storageError ? `<section class="recovery-banner recovery-banner--error" role="alert"><div><strong>Changes are not saving</strong><p>Device storage is full or unavailable. Download a JSON backup now before closing this tab.</p></div><div class="button-row"><button class="button button--soft" data-action="backup-plain">Download backup</button><button class="button button--quiet" data-view="settings">Backups</button></div></section>` : ''
    root.innerHTML = `<div class="app-frame"><header class="topbar"><a class="brand" href="https://censorislabs.online/#/apps" aria-label="CensorisLabs app suite"><span class="brand-symbol">c</span><span>CENSORISLABS<small>LOCAL-FIRST SOFTWARE</small></span></a><span class="privacy-pill"><i></i> PRIVATE · ON THIS DEVICE</span><button class="icon-button topbar-menu" data-action="view-settings" aria-label="Settings">⚙</button></header><main class="main-content">${recoveryNotice}${storageNotice}<section class="app-heading"><div><p class="eyebrow">A SMALL CORNER OF THE LIBRARY</p><h1>Reading <em>Tracker</em></h1></div><span class="local-label">OFFLINE FRIENDLY <b>·</b> NO ACCOUNT</span></section><nav class="main-nav" aria-label="Main navigation">${[['home','Today'],['library','Books'],['calendar','Calendar'],['timer','Timer'],['notes','Notes'],['insights','Insights'],['buddy','Buddy'],['tools','Toolkit'],['settings','Settings']].map(([id,label])=>`<button class="nav-tab ${view===id?'nav-tab--active':''}" data-view="${id}">${label}</button>`).join('')}</nav><div class="page-content">${pages[view]()}</div><footer class="app-footer"><span>Made for the books you carry with you.</span><span>Data lives on this device · <button class="text-link" data-view="settings">Backups & privacy</button></span></footer></main>${modal?renderModal():''}<div class="toast-region" role="status" aria-live="polite">${notice?`<div class="toast">${esc(notice)}</div>`:''}</div></div>`
    wireInputs()
    fillSessionForm()
  }
  function renderToast() { const node = $('.toast-region',root); if(node) node.innerHTML=notice?`<div class="toast">${esc(notice)}</div>`:'' }

  function renderModal() {
    if(modal==='add') return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="dialog-head"><div><p class="eyebrow">${editingBookId?'EDIT BOOK DETAILS':'ADD TO YOUR SHELVES'}</p><h2 id="dialog-title">${editingBookId?'Edit book':'A new book'}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><form id="book-form"><label class="field"><span>Book title *</span><input name="title" id="lookup-title" required maxlength="160" placeholder="Type a title"></label><div class="lookup-row"><p>Optional book lookup checks Google Books and Open Library. The title or ISBN is sent only when you press the button. Compare the result to your copy before saving.</p><button class="button button--quiet" type="button" data-action="lookup">Find book details</button></div><div class="camera-box"><div class="camera-copy"><b>Use your camera</b><span>Take or choose a cover photo. Text recognition runs on your device; only the words it reads are sent to Google Books or Open Library when you ask it to guess. The first scan needs internet to load the reading engine. Your photo stays private on this device.</span></div><div class="button-row"><button class="button button--soft" type="button" data-action="camera-start">Open camera / scan ISBN</button><button class="button button--quiet" type="button" data-action="camera-stop">Stop camera</button><button class="button button--quiet" type="button" data-action="camera-capture" disabled>Take photo & guess</button><label class="button button--soft cover-file-label">Choose cover photo<input id="cover-photo-file" type="file" accept="image/*" capture="environment"></label><button class="button button--quiet" type="button" data-action="guess-cover" disabled>Try title from photo</button></div><video id="book-camera" playsinline muted hidden></video><canvas id="book-camera-frame" hidden></canvas><img id="cover-preview" class="form-cover-preview" alt="Private cover photo preview" hidden><p id="camera-status" class="muted small" aria-live="polite"></p></div><label class="field"><span>Total pages (needed for a reading calendar)</span><input name="totalPages" type="number" min="1" max="100000" placeholder="Enter page count"></label><div class="field-grid"><label class="field"><span>Author</span><input name="author" maxlength="120" placeholder="Author"></label><label class="field"><span>Genre</span><input name="genre" maxlength="40" placeholder="Fiction, history…"></label></div><label class="field"><span>Synopsis</span><textarea name="synopsis" rows="2" maxlength="1200" placeholder="Optional description"></textarea></label><input name="coverUrl" type="hidden"><div class="field-grid"><label class="field"><span>ISBN</span><input name="isbn" maxlength="20" placeholder="ISBN-13 or ISBN-10"></label><label class="field"><span>Publisher</span><input name="publisher" maxlength="120" placeholder="Publisher from your edition"></label></div><div class="field-grid"><label class="field"><span>Publication date</span><input name="published" maxlength="30" placeholder="Year or date"></label><label class="field"><span>Format</span><select name="format"><option>Print</option><option>eBook</option><option>Audiobook</option><option>PDF</option><option>Article</option><option>Other</option></select></label></div><div class="field-grid"><label class="field"><span>Edition / binding</span><input name="edition" maxlength="80" placeholder="Paperback, 2nd edition"></label><label class="field"><span>Series or universe</span><input name="series" maxlength="100" placeholder="Series name"></label></div><div class="field-grid"><label class="field"><span>Order in series</span><input name="seriesOrder" maxlength="20" placeholder="e.g. 2 or 2.5"></label><label class="field"><span>Status</span><select name="status">${STATUSES.map(([v,l])=>`<option value="${v}" ${v==='reading'?'selected':''}>${l}</option>`).join('')}</select></label></div><div class="field-grid"><label class="field"><span>Tags (comma separated)</span><input name="tags" maxlength="100" placeholder="bedtime, book club"></label><label class="field"><span>Purchase price (optional)</span><input name="price" type="number" min="0" step="0.01" placeholder="0.00"></label></div><label class="field signed-field"><span><input type="checkbox" name="signed"> Signed copy</span></label><fieldset class="days-field"><legend>Reading days</legend><div class="weekday-picker">${DAYS.map((d,i)=>`<label><input name="readDays" type="checkbox" value="${(i+1)%7}" checked><span>${d}</span></label>`).join('')}</div></fieldset><div class="field-grid"><label class="field"><span>Start date</span><input name="startDate" type="date" value="${today()}"></label><label class="field"><span>How challenging is it?</span><select name="difficulty">${DIFFICULTIES.map(d=>`<option value="${d.id}" ${d.id==='medium'?'selected':''}>${esc(d.label)} — ${esc(d.hint)}</option>`).join('')}</select></label></div><p class="plan-explain">Your first reading day is exactly one page. Daily goals build at a slower pace for harder books. We’ll make a dated calendar once the book’s page count is set.</p><div class="dialog-actions"><button class="button button--primary" type="submit">${editingBookId?'Save book changes':'Add book & make plan'}</button><button class="button button--soft" type="button" data-action="close-modal">Cancel</button></div></form></section></div>`
    if(modal==='metadata-confirm') return `<div class="modal-backdrop"><section class="dialog metadata-dialog" role="dialog" aria-modal="true" aria-labelledby="match-title"><div class="dialog-head"><div><p class="eyebrow">BOOK MATCH · ${esc(matchSource)}</p><h2 id="match-title">Did we guess it?</h2></div><button class="icon-button" data-action="metadata-edit" aria-label="Return to edit">×</button></div><p class="muted">The lookup can match another edition. Compare the publisher and title to the copy in your hand, and correct anything below before you continue.</p><div class="field-grid"><label class="field"><span>Real book title</span><input id="match-title-input" maxlength="160" value="${esc(bookDraft?.title||'')}"></label><label class="field"><span>Publisher on your copy</span><input id="match-publisher-input" maxlength="120" value="${esc(bookDraft?.publisher||'')}"></label></div><div class="field-grid"><label class="field"><span>Edition / binding on your copy</span><input id="match-edition-input" maxlength="80" value="${esc(bookDraft?.edition||'')}"></label><label class="field"><span>Page count in your copy</span><input id="match-pages-input" type="number" min="1" max="100000" value="${esc(bookDraft?.totalPages||'')}"></label></div><label class="field"><span>ISBN from your copy</span><input id="match-isbn-input" maxlength="20" value="${esc(bookDraft?.isbn||'')}"></label><p class="plan-explain">The photo stays on this device and is not uploaded. OCR reads text locally; verify the matched title, publisher, edition and page count against your copy.</p><div class="dialog-actions"><button class="button button--primary" data-action="metadata-confirm">Looks right — continue</button><button class="button button--soft" data-action="metadata-edit">I’ll correct more details</button></div></section></div>`
    if(modal==='book') {
      const b=state.books.find(x=>x.id===activeBook); if(!b) return ''
      const target=b.plan?currentTarget(b.plan,b.currentPage,today()):null
      const loan=b.loan||{status:'owned',person:'',dueDate:''}
      const dimensions=['story','prose','pace','impact','reread']
      return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog dialog--wide" role="dialog" aria-modal="true"><div class="dialog-head"><div><p class="eyebrow">YOUR BOOK</p><h2>${esc(b.title)}</h2><p class="muted">${esc(b.author||'Author not set')} ${b.genre?`· ${esc(b.genre)}`:''} ${b.format?`· ${esc(b.format)}`:''}</p></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div>${b.coverUrl?`<img class="detail-cover" src="${esc(b.coverUrl)}" alt="Cover of ${esc(b.title)}" referrerpolicy="no-referrer">`:''}<div class="book-detail-stats">${statusTag(b.status)}<span>${b.currentPage} / ${b.totalPages||'—'} pages</span><span>${progress(b)}% complete</span><button class="text-link" data-action="favorite" data-id="${esc(b.id)}">${b.favorite?'★ Favorite':'☆ Add favorite'}</button></div>${progressBar(b)}<div class="metadata-line">${b.publisher?`<span>${esc(b.publisher)}</span>`:''}${b.isbn?`<span>ISBN ${esc(b.isbn)}</span>`:''}${b.published?`<span>Published ${esc(b.published)}</span>`:''}${b.edition?`<span>${esc(b.edition)}</span>`:''}${b.signed?'<span>Signed copy</span>':''}${b.series?`<span>${esc(b.series)}${b.seriesOrder?` · ${esc(b.seriesOrder)}`:''}</span>`:''}${b.price?`<span>Paid ${esc(Number(b.price).toFixed(2))}</span>`:''}</div>${b.synopsis?`<p class="book-synopsis">${esc(b.synopsis)}</p>`:''}<div class="detail-grid"><div class="detail-box"><span>Overall rating</span><div class="rating-picker">${[1,2,3,4,5].map(n=>`<button class="icon-button ${n<=b.rating?'rating--on':''}" data-action="rate" data-id="${esc(b.id)}" data-rating="${n}" aria-label="Rate ${n} of 5">★</button>`).join('')}</div></div><label class="field"><span>Status / shelf</span><select data-action="status" data-id="${esc(b.id)}">${STATUSES.map(([v,l])=>`<option value="${v}" ${b.status===v?'selected':''}>${l}</option>`).join('')}</select></label></div><div class="review-area"><p class="eyebrow">YOUR RATING MATRIX</p><div class="rating-matrix">${dimensions.map(key=>`<label class="field"><span>${key==='reread'?'Re-readability':key[0].toUpperCase()+key.slice(1)}</span><select data-rating-dimension="${key}" data-id="${esc(b.id)}"><option value="">Not rated</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${Number(b.ratings?.[key])===n?'selected':''}>${n} / 5</option>`).join('')}</select></label>`).join('')}</div><label class="field review-field"><span>Personal review</span><textarea data-field="review" data-id="${esc(b.id)}" rows="3" maxlength="2000" placeholder="What stayed with you?">${esc(b.review||'')}</textarea></label></div><div class="loan-box"><div><p class="eyebrow">COPY & LOAN NOTES</p><strong>${loan.status==='lent'?'This copy is lent out':loan.status==='borrowed'?'Borrowed copy':'Your copy'}</strong></div><div class="field-grid"><label class="field"><span>Copy status</span><select data-loan-field="status" data-id="${esc(b.id)}"><option value="owned" ${loan.status==='owned'?'selected':''}>Owned / available</option><option value="lent" ${loan.status==='lent'?'selected':''}>Lent to someone</option><option value="borrowed" ${loan.status==='borrowed'?'selected':''}>Borrowed from someone</option></select></label><label class="field"><span>Person / library</span><input data-loan-field="person" data-id="${esc(b.id)}" value="${esc(loan.person||'')}" maxlength="100" placeholder="Name"></label></div><label class="field"><span>Return date</span><input data-loan-field="dueDate" data-id="${esc(b.id)}" type="date" value="${esc(loan.dueDate||'')}"></label></div>${target&&target.kind!=='done'?`<div class="today-target"><strong>${target.pages} pages</strong> left in your next plan day · pages ${target.from}–${target.to}<button class="text-link" data-action="read-plan" data-id="${esc(b.id)}" data-end="${target.to}">Log it</button></div>`:''}<div class="detail-plan">${b.plan?`<div class="panel-heading"><div><p class="eyebrow">YOUR READING MAP</p><h3>${b.plan.days.length} reading days</h3></div><span class="muted">${esc(b.plan.difficulty)} · due ${esc(fmtDayMonth(b.plan.days.at(-1).date))}</span></div><div class="plan-summary"><span>${b.plan.days.filter(d=>b.currentPage>=d.endPage).length} days complete</span><span>${b.totalPages-b.currentPage} pages left</span></div>`:`<p class="muted">No plan yet. Add a total page count to create a calendar.</p>`}<div class="button-row"><button class="button button--primary" data-action="${b.plan?'replan':'plan-open'}" data-id="${esc(b.id)}">${b.plan?'Rebuild plan from today':'Make a reading calendar'}</button><button class="button button--soft" data-action="log-open" data-id="${esc(b.id)}">Log session</button></div></div><div class="button-row detail-bottom"><button class="button button--quiet" data-action="edit-book" data-id="${esc(b.id)}">Edit book</button><button class="button button--quiet" data-action="note-open" data-id="${esc(b.id)}">＋ Note</button><button class="button button--quiet" data-action="quote-open" data-id="${esc(b.id)}">＋ Highlight</button><button class="button button--quiet danger-link" data-action="delete-book" data-id="${esc(b.id)}">Remove book</button></div></section></div>`
    }
    if(modal==='session') {
      const b=state.books.find(x=>x.id===activeBook)
      return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog" role="dialog" aria-modal="true"><div class="dialog-head"><div><p class="eyebrow">A LITTLE TIME WELL SPENT</p><h2 id="dialog-title">Log a session</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><form id="session-form"><label class="field"><span>Book</span><select name="bookId">${state.books.map(x=>`<option value="${esc(x.id)}" ${x.id===(b?.id||'')?'selected':''}>${esc(x.title)}</option>`).join('')}</select></label><div class="field-grid"><label class="field"><span>Pages read</span><input name="pages" type="number" min="0" value="0"></label><label class="field"><span>Minutes</span><input name="minutes" type="number" min="0" value="${timerStart||elapsed?Math.floor((elapsed+(timerStart?Date.now()-timerStart:0)/1000)/60):0}"></label></div><div class="field-grid"><label class="field"><span>Words (for reading-speed estimate)</span><input name="words" type="number" min="0" placeholder="Optional"></label><label class="field"><span>Chapter / section</span><input name="chapter" maxlength="80" placeholder="Optional"></label></div><div class="field-grid"><label class="field"><span>Where did you read?</span><select name="place"><option value="">Choose a place</option><option>Home</option><option>Commute</option><option>Cafe</option><option>Library</option><option>Outdoors</option><option>Other</option></select></label><label class="field"><span>Reading ritual</span><input name="ritual" maxlength="60" placeholder="Tea, quiet room…"></label></div><div class="field-grid"><label class="field"><span>Reading mood</span><select name="mood"><option value="">Not noted</option><option>Calm</option><option>Curious</option><option>Focused</option><option>Tired</option><option>Inspired</option></select></label><label class="field"><span>Focus after reading (1–5)</span><select name="focus"><option value="0">Skip</option><option value="1">1 · scattered</option><option value="2">2</option><option value="3">3 · okay</option><option value="4">4</option><option value="5">5 · absorbed</option></select></label></div><label class="field"><span>Session date</span><input name="date" type="date" value="${activeSessionId ? esc(state.sessions.find(s=>s.id===activeSessionId)?.date || today()) : today()}"></label><label class="field"><span>A quick note (optional)</span><textarea name="memo" rows="2" maxlength="500" placeholder="What did you notice?"></textarea></label><div class="dialog-actions"><button class="button button--primary">Save session</button><button type="button" class="button button--soft" data-action="close-modal">Cancel</button></div></form></section></div>`
    }
    if(modal==='note'||modal==='quote') {
      const isQuote=modal==='quote'
      return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog" role="dialog" aria-modal="true"><div class="dialog-head"><div><p class="eyebrow">${isQuote?'SAVE A PASSAGE':'ADD A NOTE'}</p><h2>${isQuote?'A line worth keeping':'A thought in the margin'}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><form id="${isQuote?'quote':'note'}-form"><label class="field"><span>Book</span><select name="bookId">${state.books.map(b=>`<option value="${esc(b.id)}" ${b.id===activeBook?'selected':''}>${esc(b.title)}</option>`).join('')}</select></label>${!isQuote?`<label class="field"><span>Start with a template</span><select id="note-template"><option value="">Choose a prompt…</option><option value="reflection">Reflection</option><option value="chapter">Chapter summary</option><option value="question">Question & answer</option><option value="character">Person or concept</option></select></label>`:''}<div class="field-grid"><label class="field"><span>${isQuote?'Quote':'Note'}</span><textarea name="text" rows="4" maxlength="2000" required placeholder="${isQuote?'Write or paste the passage here':'Write a thought to remember'}"></textarea></label><label class="field"><span>Page number</span><input type="number" name="page" min="0" value=""><span>Chapter / timestamp</span><input name="chapter" maxlength="80" placeholder="Optional"></label></div>${!isQuote?`<button type="button" class="text-link" data-action="voice-note">🎙 Dictate a note</button>`:`<label class="field"><span>Theme tags (comma separated)</span><input name="tags" maxlength="120" placeholder="friendship, courage, ideas"></label><label class="field"><span>My thought (optional)</span><input name="comment" maxlength="240" placeholder="Why you saved it"></label>`}<div class="dialog-actions"><button class="button button--primary">Save ${isQuote?'highlight':'note'}</button><button type="button" class="button button--soft" data-action="close-modal">Cancel</button></div></form></section></div>`
    }
    if(modal==='encrypt') return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog" role="dialog" aria-modal="true"><div class="dialog-head"><div><p class="eyebrow">PROTECT THIS BACKUP FILE</p><h2>Encrypted backup</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><form id="encrypt-form"><p class="muted">A passphrase encrypts this exported file with AES-256-GCM. It cannot be recovered if you forget it. Your in-app library remains stored locally and is not encrypted by this passphrase.</p><label class="field"><span>Passphrase (8 characters minimum)</span><input name="pass" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Confirm passphrase</span><input name="confirm" type="password" minlength="8" required autocomplete="new-password"></label><div class="dialog-actions"><button class="button button--primary">Download encrypted backup</button><button type="button" class="button button--soft" data-action="close-modal">Cancel</button></div></form></section></div>`
    if(modal==='delete') return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog" role="alertdialog" aria-modal="true"><div class="dialog-head"><div><p class="eyebrow">REMOVE FROM YOUR LIBRARY</p><h2>Are you sure?</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><p class="muted">Removing this book also removes its reading sessions, notes, highlights, and reading plan from this device.</p><div class="dialog-actions"><button class="button button--danger" data-action="delete-confirm" data-id="${esc(activeBook)}">Remove book and its history</button><button class="button button--soft" data-action="close-modal">Keep it</button></div></section></div>`
    if(modal==='recall') { const q=state.quotes.find(x=>x.id===activeQuoteId); return `<div class="modal-backdrop" data-action="close-modal"><section class="dialog recall-dialog" role="dialog" aria-modal="true"><div class="dialog-head"><div><p class="eyebrow">ACTIVE RECALL · JUST FOR YOU</p><h2>What do you remember?</h2></div><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div>${q?`<p class="muted">Think back to this passage${q.chapter?` from ${esc(q.chapter)}`:''}${q.page?` on page ${q.page}`:''}. Take a moment before revealing it.</p>${recallRevealed?`<blockquote class="recall-quote">${esc(q.text)}</blockquote>${q.comment?`<p class="muted">Your note: ${esc(q.comment)}</p>`:''}<p class="muted small">${esc(bookName(state,q.bookId))}</p><div class="dialog-actions"><button class="button button--primary" data-action="recall-next">Another highlight</button><button class="button button--soft" data-action="close-modal">Done</button></div>`:`<div class="recall-pause">✦</div><button class="button button--primary" data-action="recall-reveal">Show the highlight</button>`}`:`<p class="muted">Save a few highlights first, then come back to practice recalling them.</p>`}</section></div>` }
    return ''
  }

  function fillSessionForm() {
    const form = $('#session-form', root)
    if (!form || !activeSessionId) return
    const session = state.sessions.find(s => s.id === activeSessionId)
    if (!session) return
    const title = $('#dialog-title', root)
    if (title) title.textContent = 'Edit session'
    const submit = form.querySelector('.dialog-actions .button--primary')
    if (submit) submit.textContent = 'Save changes'
    for (const key of ['bookId','pages','minutes','words','chapter','place','ritual','mood','focus','memo','date']) {
      if (form.elements[key]) form.elements[key].value = session[key] ?? ''
    }
    const actions = form.querySelector('.dialog-actions')
    if (actions && !actions.querySelector('[data-action="session-delete"]')) {
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.className = 'text-link danger-link'
      remove.dataset.action = 'session-delete'
      remove.dataset.id = session.id
      remove.textContent = 'Delete this session'
      actions.prepend(remove)
    }
  }

  function wireInputs() {
    const search=$('#book-search',root); if(search) search.addEventListener('input',()=>{query=search.value;const pos=search.selectionStart;const content=$('.page-content',root);if(content){content.innerHTML=libraryPage();const next=$('#book-search',root);next?.focus();next?.setSelectionRange(pos,pos);wireInputs()}})
    $('#book-filter',root)?.addEventListener('change',e=>{filter=e.target.value;render()})
    $('#book-collection-filter',root)?.addEventListener('change',e=>{collectionFilter=e.target.value;render()})
    $('#book-sort',root)?.addEventListener('change',e=>{sort=e.target.value;render()})
    $('#timer-book',root)?.addEventListener('change',e=>{timerBook=e.target.value})
    $('#buddy-name',root)?.addEventListener('change',async e=>{state.buddyName=e.target.value.trim().slice(0,24)||'Page';await persist();render()})
    $$('[data-field="review"]',root).forEach(el=>el.addEventListener('change',async e=>{const b=state.books.find(x=>x.id===e.target.dataset.id);if(b){b.review=e.target.value;await persist();toast('Review saved.')}}))
    $$('[data-action="status"]',root).forEach(el=>el.addEventListener('change',async e=>{const b=state.books.find(x=>x.id===e.target.dataset.id);if(b){b.status=e.target.value;if(b.status==='finished'){b.currentPage=b.totalPages||b.currentPage;b.finishedAt ||= today()}await persist();render()}}))
    $$('[data-rating-dimension]',root).forEach(el=>el.addEventListener('change',async e=>{const b=state.books.find(x=>x.id===e.target.dataset.id);if(b){b.ratings||={};b.ratings[e.target.dataset.ratingDimension]=Number(e.target.value)||0;await persist();toast('Rating saved.')}}))
    $$('[data-loan-field]',root).forEach(el=>el.addEventListener('change',async e=>{const b=state.books.find(x=>x.id===e.target.dataset.id);if(b){b.loan||={status:'owned',person:'',dueDate:''};b.loan[e.target.dataset.loanField]=e.target.value;await persist();render()}}))
    $$('[data-tool]',root).forEach(el=>el.addEventListener('change',async e=>{const b=state.books.find(x=>x.id===e.target.dataset.id);if(!b)return;const key=e.target.dataset.tool,value=e.target.value;if(key==='priority')b.priorityRank=Number(value);else b[key==='feel'?'readingFeel':key]=value;if(key==='condition')state.conditionLogs.push({id:uid(),bookId:b.id,condition:value,note:'Condition updated',date:today()});await persist();render();toast('Book details saved locally.')}))
    $$('[data-pref]',root).forEach(el=>el.addEventListener('change',async e=>{const key=e.target.dataset.pref,value=e.target.value;if(key==='accent')state.accent=value;else if(key==='fontScale')state.toolPrefs.fontScale=Number(value);else if(key==='density')state.toolPrefs.density=value;else if(key==='reduceMotion')state.toolPrefs.reduceMotion=value==='true';await persist();render()}))
    $('#note-template',root)?.addEventListener('change',e=>{const area=$('#note-form [name="text"]',root);const templates={reflection:'What stood out to me?\n\nWhy it matters to me:\n\nA question I still have:',chapter:'Chapter / section summary:\n\nMain idea:\n\nOne detail to remember:',question:'Question:\n\nMy current answer:\n\nWhat would change my mind?',character:'Person or concept:\n\nWhat I learned:\n\nRelated page / chapter:'};if(area&&templates[e.target.value])area.value=templates[e.target.value]})
  }

  function captureBookDraft() {
    const form=$('#book-form',root);if(!form)return
    const fd=new FormData(form);bookDraft=Object.fromEntries(fd.entries());bookDraft.readDays=fd.getAll('readDays').map(Number);bookDraft.signed=fd.get('signed')==='on'
  }
  function draftFromBook(b) {
    return {
      title:b.title||'', author:b.author||'', genre:b.genre||'', synopsis:b.synopsis||'', isbn:b.isbn||'',
      publisher:b.publisher||'', published:b.published||'', coverUrl:b.coverUrl||'', format:b.format||'Print',
      edition:b.edition||'', signed:Boolean(b.signed), series:b.series||'', seriesOrder:b.seriesOrder||'',
      status:b.status||'reading', tags:(b.tags||[]).join(', '), price:b.price??'', totalPages:b.totalPages||'',
      startDate:b.startedAt||b.createdAt||today(), difficulty:b.plan?.difficulty||'medium',
      readDays:b.plan?.readingDays?.length?b.plan.readingDays:state.readingDays,
    }
  }
  function fillBookDraft() {
    if(!bookDraft)return
    const form=$('#book-form',root);if(!form)return
    for(const el of form.elements){if(!el.name)continue;if(el.name==='readDays')el.checked=(bookDraft.readDays||[]).includes(Number(el.value));else if(el.name==='signed')el.checked=Boolean(bookDraft.signed);else if(bookDraft[el.name]!=null)el.value=bookDraft[el.name]}
    syncCoverPreview()
  }
  function syncCoverPreview() {
    const input=$('#book-form',root)?.elements.coverUrl,preview=$('#cover-preview',root)
    if(!input||!preview)return
    preview.hidden=!input.value
    if(input.value)preview.src=input.value
    else preview.removeAttribute('src')
  }
  function applyMatchAndReturnToForm(confirmed) {
    if(!bookDraft)return
    bookDraft.title=$('#match-title-input',root)?.value.trim()||bookDraft.title
    bookDraft.publisher=$('#match-publisher-input',root)?.value.trim()||''
    bookDraft.edition=$('#match-edition-input',root)?.value.trim()||''
    bookDraft.totalPages=$('#match-pages-input',root)?.value||''
    bookDraft.isbn=$('#match-isbn-input',root)?.value.trim()||''
    modal='add';render();fillBookDraft()
    toast(confirmed?'Match saved. You can still edit any field before adding it.':'Edit any detail to match your own copy.')
  }

  async function submitForm(form) {
    const fd=new FormData(form)
    if(form.id==='book-form') {
      const title=String(fd.get('title')||'').trim(), pages=Math.floor(Number(fd.get('totalPages'))||0)
      if(!title) return toast('Add a book title first.')
      const isbn=String(fd.get('isbn')||'').trim(),isbnKey=isbn.replace(/[\s-]/g,'').toUpperCase()
      if(isbn&&!isValidIsbn(isbn))return toast('That ISBN check digit looks incorrect. Check the number on your copy.')
      const duplicate=state.books.find(b=>b.id!==editingBookId&&((isbnKey&&String(b.isbn||'').replace(/[\s-]/g,'').toUpperCase()===isbnKey)||(!isbnKey&&String(b.title).trim().toLowerCase()===title.toLowerCase()&&String(b.author||'').trim().toLowerCase()===String(fd.get('author')||'').trim().toLowerCase())))
      if(duplicate&&!confirm(`“${duplicate.title}” is already in your library${duplicate.isbn?` (ISBN ${duplicate.isbn})`:''}. Add this copy or edition too?`))return
      const readDays=fd.getAll('readDays').map(Number); const startDate=String(fd.get('startDate')||today())
      const fields={title,author:String(fd.get('author')||'').trim(),genre:String(fd.get('genre')||'').trim(),synopsis:String(fd.get('synopsis')||'').trim(),isbn,publisher:String(fd.get('publisher')||'').trim(),published:String(fd.get('published')||'').trim(),coverUrl:String(fd.get('coverUrl')||'').trim(),format:String(fd.get('format')||'Print'),edition:String(fd.get('edition')||'').trim(),signed:fd.get('signed')==='on',series:String(fd.get('series')||'').trim(),seriesOrder:String(fd.get('seriesOrder')||'').trim(),price:Math.max(0,Number(fd.get('price'))||0),tags:String(fd.get('tags')||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,8),status:String(fd.get('status')||'reading'),totalPages:pages,startedAt:startDate}
      if(editingBookId){
        const editing=state.books.find(b=>b.id===editingBookId)
        if(!editing)return toast('That book is no longer in your library.')
        const oldPages=Number(editing.totalPages)||0
        Object.assign(editing,fields)
        if(pages>0)editing.currentPage=Math.min(Number(editing.currentPage)||0,pages)
        if(fields.status==='finished'&&pages>0)editing.currentPage=pages
        if(pages!==oldPages){
          if(pages>0&&editing.currentPage<pages){try{editing.plan=buildPlan({totalPages:pages,startDate:today(),difficulty:String(fd.get('difficulty')||'medium'),readingDays:readDays.length?readDays:state.readingDays,fromPage:editing.currentPage})}catch(error){return toast(error.message)}}
          else editing.plan=null
        } else if(editing.plan)editing.plan=reschedulePlan(editing.plan,today(),editing.currentPage)
        state.readingDays=readDays.length?readDays:state.readingDays
        editingBookId='';bookDraft=null;modal='book';await persist();render();toast('Book details saved.');return
      }
      const id=uid()
      const book={id,...fields,collection:'',priorityRank:1,readingFeel:'balanced',condition:'good',loan:{status:'owned',person:'',dueDate:''},currentPage:0,favorite:false,rating:0,ratings:{},review:'',createdAt:today(),finishedAt:'',lastReadAt:'',plan:null}
      if(pages>0) { try{book.plan=buildPlan({totalPages:pages,startDate,difficulty:String(fd.get('difficulty')||'medium'),readingDays:readDays.length?readDays:state.readingDays,fromPage:0})}catch(error){return toast(error.message)} }
      state.books.push(book);state.readingDays=readDays.length?readDays:state.readingDays;activeBook=id;bookDraft=null;modal='';stopCamera();await persist();view='library';render();toast(book.plan?`Book added with a ${book.plan.days.length}-day reading calendar.`:'Book added. Add its page count to make a calendar.')
    } else if(form.id==='session-form') {
      const session={bookId:String(fd.get('bookId')||''),date:String(fd.get('date')||today()),pages:Math.max(0,Math.floor(Number(fd.get('pages'))||0)),minutes:Math.max(0,Math.floor(Number(fd.get('minutes'))||0)),words:Math.max(0,Math.floor(Number(fd.get('words'))||0)),chapter:String(fd.get('chapter')||'').trim(),place:String(fd.get('place')||''),ritual:String(fd.get('ritual')||'').trim(),mood:String(fd.get('mood')||''),focus:clamp(fd.get('focus'),0,5),memo:String(fd.get('memo')||'').trim()}
      if(!state.books.some(b=>b.id===session.bookId))return toast('Choose a book from your library.')
      if(!(session.pages>0||session.minutes>0))return toast('Choose a book and add pages or minutes.')
      const existing=activeSessionId?state.sessions.find(s=>s.id===activeSessionId):null
      if(existing){
        const oldPages=Number(existing.pages)||0, oldBook=state.books.find(b=>b.id===existing.bookId), newBook=state.books.find(b=>b.id===session.bookId)
        if(oldBook&&newBook&&oldBook.id!==newBook.id){adjustBookProgress(oldBook,-oldPages,existing.date);adjustBookProgress(newBook,session.pages,session.date)}
        else if(newBook)adjustBookProgress(newBook,session.pages-oldPages,session.date)
        Object.assign(existing,session)
        activeSessionId='';modal='';timerStart=0;elapsed=0;timerGoal=0;timerComplete=false;timerBreak=false;clearInterval(timerInterval);await persist();render();toast('Session updated. Book progress adjusted.');return
      }
      modal='';timerStart=0;elapsed=0;timerGoal=0;timerComplete=false;timerBreak=false;clearInterval(timerInterval);await logSession(session)
    }
    else if(form.id==='note-form'||form.id==='quote-form') {
      const isQuote=form.id==='quote-form', rec={id:uid(),bookId:String(fd.get('bookId')),page:Math.max(0,Math.floor(Number(fd.get('page'))||0)),chapter:String(fd.get('chapter')||'').trim(),text:String(fd.get('text')||'').trim(),createdAt:new Date().toISOString()}
      if(!rec.text) return toast('Write something to save first.')
      if(isQuote){rec.comment=String(fd.get('comment')||'').trim();rec.tags=String(fd.get('tags')||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,8);rec.favorite=false;state.quotes.unshift(rec)} else state.notes.unshift(rec)
      modal='';await persist();render();toast(isQuote?'Highlight saved.':'Note saved.')
    } else if(form.id==='collection-form') {
      const name=String(fd.get('name')||'').trim().slice(0,32);if(!name)return toast('Give the shelf a name.');if(state.collections.some(x=>x.toLowerCase()===name.toLowerCase()))return toast('That shelf already exists.');state.collections.push(name);await persist();render();toast('Custom shelf created.')
    } else if(form.id==='progress-form') {
      const book=state.books.find(x=>x.id===fd.get('bookId'));if(!book||!book.totalPages)return toast('Choose a book with a page count.');const next=Math.round(book.totalPages*clamp(fd.get('percent'),0,100)/100),delta=next-book.currentPage;book.currentPage=next;if(next>0&&book.status==='planning')book.status='reading';if(next>=book.totalPages){book.status='finished';book.finishedAt||=today()}else if(book.status==='finished'){book.status='reading';book.finishedAt=''}if(delta>0)state.sessions.push({id:uid(),bookId:book.id,date:today(),pages:delta,minutes:0,words:0,chapter:'',place:'',ritual:'',mood:'',focus:0,memo:'Progress set from percentage',source:'progress'});if(book.plan)book.plan=reschedulePlan(book.plan,today(),book.currentPage);await persist();render();toast(`Progress updated to ${progress(book)}%.`)
    } else if(form.id==='library-card-form') {
      const name=String(fd.get('name')||'').trim();if(!name)return toast('Add a library name.');state.libraryCards.push({id:uid(),name,number:String(fd.get('number')||'').trim(),renewalDate:String(fd.get('renewalDate')||'')});await persist();render();toast('Library card saved on this device.')
    } else if(form.id==='condition-form') {
      const book=state.books.find(x=>x.id===fd.get('bookId'));if(!book)return toast('Add a book first.');const condition=String(fd.get('condition')||'Good'),note=String(fd.get('note')||'').trim();book.condition=condition;state.conditionLogs.push({id:uid(),bookId:book.id,condition,note,date:today()});await persist();render();toast('Condition check saved.')
    } else if(form.id==='monthly-goal-form') {
      state.monthlyPageGoal=clamp(fd.get('goal'),0,100000);await persist();render();toast('Monthly reading goal saved.')
    } else if(form.id==='encrypt-form') {
      const pass=String(fd.get('pass')||'');if(pass!==String(fd.get('confirm')||''))return toast('Those passphrases do not match.')
      try{const envelope=await encryptBackup(state,pass);await download(`reading-tracker-encrypted-${today()}.json`,JSON.stringify(envelope,null,2),'application/json');modal='';render();toast('Encrypted backup saved. Keep your passphrase somewhere safe.')}catch(e){toast(e.message||'Could not encrypt backup.')}
    }
  }

  root.addEventListener('submit',e=>{e.preventDefault();submitForm(e.target)})
  root.addEventListener('change',e=>{
    if(e.target.id==='restore-file'){importingFile=e.target.files?.[0]||null;render();return}
    if(e.target.id==='goodreads-file'){goodreadsFile=e.target.files?.[0]||null;render();return}
    if(e.target.id==='cover-photo-file'){handleCoverPhoto(e.target.files?.[0]);return}
    if(e.target.matches('[data-read-day]'))return
  })
  root.addEventListener('click',async e=>{
    const viewButton=e.target.closest('[data-view]'); if(viewButton){view=viewButton.dataset.view;modal='';render();return}
    const button=e.target.closest('[data-action]');if(!button)return
    const action=button.dataset.action,id=button.dataset.id
    if(action==='close-modal'){if(e.target===button || button===e.target.closest('.icon-button')){modal='';bookDraft=null;editingBookId='';activeSessionId='';stopCamera();render()}return}
    if(action==='add-book'){bookDraft=null;editingBookId='';modal='add';render();$('#lookup-title',root)?.focus();return}
    if(action==='edit-book'){const b=state.books.find(x=>x.id===id);if(!b)return;editingBookId=id;bookDraft=draftFromBook(b);modal='add';render();fillBookDraft();return}
    if(action==='pick-next'){const pool=state.books.filter(b=>b.status==='planning');if(!pool.length)return toast('Add a planning book first, then I can choose one.');const pick=pool[Math.floor(Math.random()*pool.length)];activeBook=pick.id;modal='book';render();toast(`Picked ${pick.title} for you.`);return}
    if(action==='metadata-confirm'){applyMatchAndReturnToForm(true);return}
    if(action==='metadata-edit'){applyMatchAndReturnToForm(false);return}
    if(action==='view-settings'){view='settings';render();return}
    if(action==='book-open'){activeBook=id;modal='book';render();return}
    if(action==='session-edit'){const s=state.sessions.find(x=>x.id===id);if(!s)return;activeSessionId=id;activeBook=s.bookId;modal='session';render();return}
    if(action==='download-recovery'){const raw=recovery?.raw||readStored(CORRUPT_KEY)||'';if(!raw)return toast('No preserved data was found on this device.');await download(`reading-tracker-unreadable-${today()}.txt`,raw,'text/plain;charset=utf-8');toast('Unreadable data downloaded. Keep that file before adding new entries.');return}
    if(action==='dismiss-recovery'){recovery=null;render();return}
    if(action==='favorite'){const b=state.books.find(x=>x.id===id);if(b){b.favorite=!b.favorite;await persist();render()}return}
    if(action==='rate'){const b=state.books.find(x=>x.id===id);if(b){b.rating=Number(button.dataset.rating);await persist();render()}return}
    if(action==='log-open'){activeBook=id||state.books.find(b=>b.status==='reading')?.id||state.books[0]?.id;modal=state.books.length?'session':'';render();return}
    if(action==='plan-open'){const b=state.books.find(x=>x.id===id);if(!b)return;if(!b.totalPages){activeBook=id;modal='book';render();toast('Set the page count to create a calendar.');return}try{b.plan=buildPlan({totalPages:b.totalPages,startDate:today(),difficulty:'medium',readingDays:state.readingDays,fromPage:b.currentPage});b.status='reading';await persist();modal='';view='calendar';selectedDate=today();render();toast('Your reading calendar is ready.')}catch(err){toast(err.message)}return}
    if(action==='replan'){const b=state.books.find(x=>x.id===id);if(b){if(!b.totalPages)return toast('Add a page count first.');try{b.plan=buildPlan({totalPages:b.totalPages,startDate:today(),difficulty:b.plan?.difficulty||'medium',readingDays:b.plan?.readingDays||state.readingDays,fromPage:b.currentPage});b.status='reading';await persist();modal='';view='calendar';render();toast('Your remaining pages are mapped from today.')}catch(err){toast(err.message)}}return}
    if(action==='read-plan'){const b=state.books.find(x=>x.id===id),end=Number(button.dataset.end);if(b){const pages=Math.max(0,Math.min(b.totalPages||end,end)-b.currentPage);activeBook=id;modal='';await logSession({bookId:id,pages,minutes:0,memo:'Completed reading-plan target'})}return}
    if(action==='month-prev'||action==='month-next'){month=addMonths(month.year,month.month,action==='month-prev'?-1:1);render();return}
    if(action==='month-today'){const d=parseISO(today());month={year:d.getFullYear(),month:d.getMonth()};selectedDate=today();render();return}
    if(action==='select-date'){selectedDate=button.dataset.date;render();return}
    if(action==='note-open'||action==='quote-open'){activeBook=id||state.books.find(b=>b.status==='reading')?.id||state.books[0]?.id||'';if(!state.books.length)return toast('Add a book to your library first.');modal=action==='note-open'?'note':'quote';render();return}
    if(action==='voice-note'){const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech)return toast('Voice dictation is not supported by this browser.');const area=$('#note-form textarea',root),recognition=new Speech();recognition.lang=navigator.language||'en-US';recognition.interimResults=false;recognition.onresult=event=>{area.value=`${area.value}${area.value?' ':''}${event.results[0][0].transcript}`};recognition.onerror=()=>toast('Could not access voice dictation. Check browser microphone permission.');recognition.onend=()=>toast('Dictation finished. Review the text before saving.');recognition.start();toast('Listening. Speak your note.');return}
    if(action==='recall-start'||action==='recall-next'){if(!state.quotes.length)return toast('Save a highlight first.');const due=state.quotes.filter(q=>!q.lastRecalledAt||Date.now()-new Date(q.lastRecalledAt).getTime()>86400000);const list=due.length?due:state.quotes;activeQuoteId=list[Math.floor(Math.random()*list.length)].id;recallRevealed=false;modal='recall';render();return}
    if(action==='recall-reveal'){recallRevealed=true;const q=state.quotes.find(x=>x.id===activeQuoteId);if(q)q.lastRecalledAt=new Date().toISOString();await persist();render();return}
    if(action==='share-quote'){const q=state.quotes.find(x=>x.id===id);if(q)await makeQuoteCard(q);return}
    if(action==='note-delete'||action==='quote-delete'){if(!confirm('Remove this saved item?'))return;if(action==='note-delete')state.notes=state.notes.filter(n=>n.id!==id);else state.quotes=state.quotes.filter(q=>q.id!==id);await persist();render();toast('Removed.');return}
    if(action==='quote-favorite'){const q=state.quotes.find(x=>x.id===id);if(q){q.favorite=!q.favorite;await persist();render()}return}
    if(action==='session-delete'){const session=state.sessions.find(x=>x.id===id);if(!session)return;if(!confirm('Remove this reading session? The book progress will be adjusted.'))return;const book=state.books.find(b=>b.id===session.bookId);if(book)adjustBookProgress(book,-(Number(session.pages)||0),session.date);state.sessions=state.sessions.filter(s=>s.id!==id);activeSessionId='';modal='';await persist();render();toast('Session removed. Book progress adjusted.');return}
    if(action==='delete-book'){activeBook=id;modal='delete';render();return}
    if(action==='delete-confirm'){state.books=state.books.filter(b=>b.id!==id);state.sessions=state.sessions.filter(s=>s.bookId!==id);state.notes=state.notes.filter(n=>n.bookId!==id);state.quotes=state.quotes.filter(q=>q.bookId!==id);modal='';await persist();render();toast('Book and its reading history removed.');return}
    if(action==='avatar'){state.buddyAvatar=button.dataset.avatar;await persist();render();return}
    if(action==='save-settings'){await saveSettings();return}
    if(action==='accent'){const accents=['amber','teal'];state.accent=accents[(accents.indexOf(state.accent)+1)%accents.length];await persist();render();return}
    if(action==='save-mood'){const record={date:today(),mood:$('#daily-mood',root)?.value||'steady',energy:$('#daily-energy',root)?.value||'steady'};state.dailyMoods=state.dailyMoods.filter(x=>x.date!==today());state.dailyMoods.push(record);await persist();render();toast('Today’s mood saved on this device.') ;return}
    if(action==='quick-page'){const pages=Number(button.dataset.pages)||0;if(pages>0)await logSession({bookId:id,pages,minutes:0,memo:`Quick log · ${pages} pages`});return}
    if(action==='use-streak-freeze'){const month=today().slice(0,7);if(streakNow().current<1||readingDates(state.sessions).has(today()))return toast('A freeze is only needed on a missed day during a live streak.');if(state.streakFreezes.some(x=>x.startsWith(month)))return toast('This month’s streak freeze is already used.');state.streakFreezes.push(today());await persist();render();toast('Streak preserved for today. No pages were added.');return}
    if(action==='flashcard-create'){const quote=state.quotes.find(x=>x.id===id);if(!quote)return;if(state.flashcards.some(x=>x.quoteId===id))return toast('That highlight already has a study card.');state.flashcards.push({id:uid(),quoteId:id,bookId:quote.bookId,front:quote.comment||'What does this passage mean to you?',back:quote.text,dueDate:today(),intervalDays:0,reviews:0});await persist();render();toast('Study card created from your highlight.');return}
    if(action==='flashcard-reveal'){revealedCard=id;render();return}
    if(action==='flashcard-rate'){const card=state.flashcards.find(x=>x.id===id);if(card){Object.assign(card,rateFlashcard(card,button.dataset.rating,today()));revealedCard='';await persist();render();toast(`Next review scheduled for ${fmtDayMonth(card.dueDate)}.`)}return}
    if(action==='library-card-delete'){state.libraryCards=state.libraryCards.filter(x=>x.id!==id);await persist();render();toast('Library card removed.');return}
    if(action==='export-calendar'){if(!state.books.some(b=>b.plan?.days?.length))return toast('Make a reading plan first.');await download(`reading-calendar-${today()}.ics`,plansToICS(state.books,today()),'text/calendar;charset=utf-8');toast('Calendar file ready to import.');return}
    if(action==='export-markdown'){await download(`reading-notes-${today()}.md`,markdownArchive(state),'text/markdown;charset=utf-8');toast('Markdown archive saved.');return}
    if(action==='export-weekly'){const d=weeklyDigest(state.sessions,state.books,today());const report=`# Reading week · ${d.from} to ${d.to}\n\n- Pages: ${d.pages}\n- Reading time: ${d.minutes} minutes\n- Sessions: ${d.sessions}\n- Days read: ${d.days} of 7\n- Most read: ${d.topBook||'—'}\n`;await download(`reading-week-${today()}.md`,report,'text/markdown;charset=utf-8');toast('Weekly recap saved.');return}
    if(action==='timer-preset'){if(timerStart)return toast('Pause the timer before changing its length.');timerPreset=clamp(button.dataset.minutes,0,90);timerGoal=timerPreset*60;elapsed=0;timerComplete=false;timerBreak=false;render();return}
    if(action==='timer-break-start'){timerBreak=true;timerComplete=false;timerGoal=5*60;elapsed=0;timerStart=Date.now();clearInterval(timerInterval);timerInterval=setInterval(updateClock,1000);render();toast('Five-minute break started.');return}
    if(action==='timer-break-resume'){if(!timerBreak)return;timerStart=Date.now();clearInterval(timerInterval);timerInterval=setInterval(updateClock,1000);render();return}
    if(action==='timer-break-stop'){timerStart=0;elapsed=0;timerGoal=0;timerBreak=false;timerComplete=false;clearInterval(timerInterval);render();return}
    if(action==='timer-start'||action==='timer-resume'){if($('#timer-book',root)?.value)timerBook=$('#timer-book',root).value;if(!timerBook)timerBook=state.books.find(b=>b.status==='reading')?.id||state.books[0]?.id||'';if(!timerBook)return toast('Add a book before starting a timer.');timerBreak=false;timerComplete=false;timerGoal=timerPreset*60;timerStart=Date.now();clearInterval(timerInterval);timerInterval=setInterval(updateClock,1000);render();return}
    if(action==='timer-pause'){elapsed+=Math.floor((Date.now()-timerStart)/1000);timerStart=0;clearInterval(timerInterval);render();return}
    if(action==='timer-finish'){if(timerStart){elapsed+=Math.floor((Date.now()-timerStart)/1000);timerStart=0;clearInterval(timerInterval)}if(timerBreak){timerBreak=false;timerGoal=0;elapsed=0;timerComplete=false;render();toast('Break complete. Ready when you are.');return}activeBook=timerBook;modal='session';render();return}
    if(action==='timer-reset'){timerStart=0;elapsed=0;timerGoal=timerPreset*60;timerBreak=false;timerComplete=false;clearInterval(timerInterval);render();return}
    if(action==='backup-plain'){await download(`reading-tracker-backup-${today()}.json`,JSON.stringify(plainBackup(state),null,2),'application/json');toast('Backup saved. The plain backup is not encrypted.');return}
    if(action==='backup-encrypted'){modal='encrypt';render();return}
    if(action==='restore-backup'){await restoreBackup();return}
    if(action==='restore-snapshot'){
      const index=Number(button.dataset.index),entry=snapshots.list().find(item=>item.index===index)
      if(!entry)return toast('That snapshot is no longer on this device.')
      if(!confirm(`Restore the snapshot from ${snapshotWhen(entry.at)}? What is on this device now is kept as a snapshot first.`))return
      try{snapshots.restore(index);toast('Snapshot restored. Reopening…');setTimeout(()=>location.reload(),700)}catch(error){toast(error.message||'Could not restore that snapshot.')}
      return
    }
    if(action==='import-goodreads'){
      if(!goodreadsFile)return toast('Choose a Goodreads CSV first.')
      try{
        const parsed=parseGoodreads(await goodreadsFile.text())
        const existing=new Set(state.books.map(b=>`${String(b.title).toLowerCase()}|${String(b.author||'').toLowerCase()}`))
        const fresh=parsed.books.filter(b=>!existing.has(`${b.title.toLowerCase()}|${b.author.toLowerCase()}`))
        if(!fresh.length){goodreadsFile=null;render();return toast('No new titles were found in that export.')}
        for(const book of fresh)state.books.push({id:uid(),currentPage:0,totalPages:0,status:'planning',tags:[],favorite:false,rating:0,notes:[],quotes:[],...book})
        await persist();goodreadsFile=null;render();toast(`Imported ${fresh.length} book${fresh.length===1?'':'s'} from Goodreads.`)
      }catch(error){toast(error.message||'Could not import that CSV.')}
      return
    }
    if(action.startsWith('csv-')){const kind=action.slice(4),data=kind==='books'?booksCSV(state):kind==='sessions'?sessionsCSV(state):kind==='notes'?notesCSV(state):quotesCSV(state);await download(`reading-tracker-${kind}-${today()}.csv`,data,'text/csv;charset=utf-8');toast(`${kind} CSV ready to save.`);return}
    if(action==='print-report'){window.print();return}
    if(action==='lookup'){await lookupBook();return}
    if(action==='camera-start'){await startCamera();return}
    if(action==='camera-stop'){stopCamera();return}
    if(action==='camera-capture'){await captureCover();return}
    if(action==='guess-cover'){await guessCoverFromPhoto();return}
  })

  async function makeQuoteCard(quote) {
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630
    const ctx=canvas.getContext('2d');if(!ctx)return toast('Could not make the quote card.')
    const bg=ctx.createLinearGradient(0,0,1200,630);bg.addColorStop(0,'#263126');bg.addColorStop(1,'#111511');ctx.fillStyle=bg;ctx.fillRect(0,0,1200,630)
    ctx.strokeStyle='#bfa47a';ctx.lineWidth=2;ctx.strokeRect(34,34,1132,562)
    ctx.fillStyle='#d7b78e';ctx.font='22px Arial';ctx.fillText('CENSORISLABS  ·  READING TRACKER',72,94)
    ctx.fillStyle='#eee6d9';ctx.font='italic 43px Georgia';const words=quote.text.split(/\s+/),lines=[];let line=''
    for(const word of words){const candidate=line?`${line} ${word}`:word;if(ctx.measureText(candidate).width>980&&line){lines.push(line);line=word}else line=candidate}if(line)lines.push(line)
    const shown=lines.slice(0,7);if(lines.length>7)shown[6]=shown[6].replace(/\s+\S*$/,'…')
    const start=250-Math.max(0,shown.length-4)*24
    shown.forEach((text,i)=>ctx.fillText(text,start===250?92:92,start+i*58))
    ctx.fillStyle='#aeb4a8';ctx.font='22px Arial';ctx.fillText(`${bookName(state,quote.bookId)}${quote.page?` · page ${quote.page}`:''}`,92,516)
    ctx.fillStyle='#8ac2a2';ctx.font='18px Arial';ctx.fillText('A line worth keeping',92,557)
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
    if(!blob)return toast('Could not create the quote image.')
    try{const {Capacitor}=await import('@capacitor/core');if(Capacitor.isNativePlatform()){const [{Filesystem,Directory},{Share}]=await Promise.all([import('@capacitor/filesystem'),import('@capacitor/share')]);const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));const saved=await Filesystem.writeFile({path:`reading-quote-${today()}.png`,data:btoa(binary),directory:Directory.Cache});await Share.share({title:'Reading quote',url:saved.uri,dialogTitle:'Save or share this quote'});return}}catch{ }
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`reading-quote-${today()}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);toast('Quote card saved as a PNG.')
  }

  async function saveSettings() {
    const weekly=Number($('#weekly-goal',root)?.value), yearly=Number($('#yearly-goal',root)?.value)
    if(Number.isFinite(weekly))state.weeklyGoal=clamp(weekly,0,10080)
    if(Number.isFinite(yearly))state.yearlyGoal=clamp(yearly,0,500)
    state.yearlyPageGoal=clamp($('#yearly-page-goal',root)?.value||state.yearlyPageGoal,0,1000000)
    const challengeName=$('#challenge-name',root)?.value.trim()||''
    if(challengeName){const target=Math.floor(Number($('#challenge-target',root)?.value)||0),endDate=$('#challenge-end',root)?.value||'';if(target<1||!endDate||endDate<today())return toast('Give the sprint a target and a future finish date.');state.challenge={name:challengeName,metric:$('#challenge-metric',root)?.value==='minutes'?'minutes':'pages',target,startDate:state.challenge?.name===challengeName?state.challenge.startDate:today(),endDate}}
    else state.challenge=null
    const checks=$$('[data-read-day]:checked',root).map(el=>Number(el.dataset.readDay));if(checks.length)state.readingDays=checks
    const time=$('#reminder-time',root)?.value||''
    if(time&&!('Notification' in window)){toast('This browser does not support reminders.');return}
    if(time&&Notification.permission==='default'){const permission=await Notification.requestPermission();if(permission!=='granted'){state.reminderTime='';await persist();render();return toast('Notification permission was not granted.')}}
    state.reminderTime=typeof Notification !== 'undefined' && Notification.permission==='granted'?time:''
    await persist();render();toast(state.reminderTime?'Preferences saved. Reminder runs while this app is open.':'Preferences saved.')
  }
  async function restoreBackup() {
    if(!importingFile)return toast('Choose a JSON backup file first.')
    try{const envelope=readBackupText(await importingFile.text());const data=envelope.encrypted?await decryptBackup(envelope,$('#restore-pass',root)?.value||''):envelope.data;if(!data||!Array.isArray(data.books)||!Array.isArray(data.sessions))throw new Error('The backup is missing its book or session list.');if(!confirm('Restore this backup? It replaces the data currently stored on this device. The current library is kept as a snapshot first.'))return;snapshots.snapshot({force:true});try{localStorage.setItem(BACKUP_KEY,JSON.stringify(state))}catch{}Object.assign(state,normalize(data));recovery=null;await persist();render();toast('Backup restored to this device.')}catch(error){toast(error.message||'Could not restore this backup.')}
  }
  async function lookupBook() {
    const title=$('#lookup-title',root)?.value.trim()||'', isbn=$('#book-form',root)?.elements.isbn.value.trim()||'';if(!title&&!isbn)return toast('Type a book title or scan/enter its ISBN first.');if(isbn&&!isValidIsbn(isbn))return toast('That ISBN check digit looks incorrect. Check the number on your copy.')
    captureBookDraft()
    const btn=$('[data-action="lookup"]',root);if(btn){btn.disabled=true;btn.textContent='Looking…'}
    try {
      let meta=null, source='Google Books', googleError=null
      try{const query=isbn?`isbn:${encodeURIComponent(isbn)}`:`intitle:${encodeURIComponent(title)}`,google=await fetch(`https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=5`);if(google.ok){const data=await google.json(),items=data.items||[],item=items.find(x=>x.volumeInfo?.pageCount)||items[0];if(item?.volumeInfo){const v=item.volumeInfo,ids=v.industryIdentifiers||[];meta={title:v.title,author:(v.authors||[]).slice(0,2).join(', '),pages:v.pageCount,genre:(v.categories||[])[0],synopsis:v.description,coverUrl:(v.imageLinks?.thumbnail||v.imageLinks?.smallThumbnail||'').replace(/^http:/,'https:'),isbn:(ids.find(x=>x.type==='ISBN_13')||ids[0])?.identifier,published:v.publishedDate,publisher:v.publisher}}}}catch(error){googleError=error}
      if(!meta?.pages){source='Open Library';const lookup=isbn?`isbn=${encodeURIComponent(isbn)}`:`title=${encodeURIComponent(title)}`,response=await fetch(`https://openlibrary.org/search.json?${lookup}&limit=5&fields=title,author_name,number_of_pages_median,first_publish_year,cover_i,isbn,publish_date,subject,key,publisher`);if(!response.ok){if(googleError)throw new Error('Book lookup is unavailable. You can still enter the details yourself.');throw new Error('Book search is unavailable right now. Enter details from your copy instead.')}const data=await response.json(),choice=(data.docs||[]).find(d=>d.number_of_pages_median)||(data.docs||[])[0];if(choice){meta={title:choice.title,author:(choice.author_name||[]).slice(0,2).join(', '),pages:choice.number_of_pages_median,genre:(choice.subject||[])[0],coverUrl:choice.cover_i?`https://covers.openlibrary.org/b/id/${choice.cover_i}-M.jpg`:'',isbn:(choice.isbn||[]).find(x=>String(x).length>=10)||(choice.isbn||[])[0],published:choice.first_publish_year||choice.publish_date?.[0],publisher:(choice.publisher||[])[0]};if(choice.key){try{const work=await fetch(`https://openlibrary.org${choice.key}.json`);if(work.ok){const info=await work.json();meta.synopsis=typeof info.description==='string'?info.description:info.description?.value||''}}catch{}}}}
      if(!meta)throw new Error('No match found. You can enter the book details yourself.')
      bookDraft={...(bookDraft||{}),title:meta.title||title,author:meta.author||bookDraft?.author||'',totalPages:meta.pages||bookDraft?.totalPages||'',genre:meta.genre||bookDraft?.genre||'',synopsis:(meta.synopsis||bookDraft?.synopsis||'').replace(/<[^>]*>/g,'').slice(0,1200),coverUrl:bookDraft?.coverUrl?.startsWith('data:image/')?bookDraft.coverUrl:(meta.coverUrl||bookDraft?.coverUrl||''),isbn:isbn||meta.isbn||bookDraft?.isbn||'',published:meta.published||bookDraft?.published||'',publisher:meta.publisher||bookDraft?.publisher||'',edition:bookDraft?.edition||''}
      matchSource=coverGuessMode?`${source} · cover photo`:source;stopCamera();modal='metadata-confirm';render()
    } catch(error) { toast(error.message||'Could not find book details.') }
    finally {const current=$('[data-action="lookup"]',root);if(current){current.disabled=false;current.textContent='Find book details'}}
  }
  async function startCamera() {
    const video=$('#book-camera',root),status=$('#camera-status',root),capture=$('[data-action="camera-capture"]',root)
    if(!video)return
    if(!navigator.mediaDevices?.getUserMedia){if(status)status.textContent='Camera access is unavailable here. Enter the ISBN from your copy instead.';return toast('This app needs HTTPS and a camera-enabled browser.')}
    try {
      cameraStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})
      video.srcObject=cameraStream;video.hidden=false;await video.play();if(capture)capture.disabled=false
      if(!('BarcodeDetector'in window)){if(status)status.textContent='Camera is ready for a local cover photo. This browser cannot scan ISBN barcodes; enter the ISBN manually.';return}
      const supported=await window.BarcodeDetector.getSupportedFormats(),formats=['ean_13','ean_8','upc_a','upc_e','code_128'].filter(f=>supported.includes(f))
      if(!formats.length){if(status)status.textContent='This camera does not support ISBN scanning. Enter the number printed by the barcode.';return}
      cameraDetector=new window.BarcodeDetector({formats});if(status)status.textContent='Point the camera at the ISBN barcode on the back. Scanning happens on this device.';scanBarcode()
    } catch(error) { stopCamera();if(status)status.textContent='Camera permission was not granted or the camera is busy.';toast('Could not open the camera. Check camera permission and try again.') }
  }
  async function scanBarcode() {
    const video=$('#book-camera',root);if(!video||!cameraDetector||!cameraStream)return
    try{const results=await cameraDetector.detect(video);const match=results.find(x=>/^(978|979)\d{10}$/.test(String(x.rawValue||''))||/^\d{9}[\dX]$/i.test(String(x.rawValue||'')));if(match){const form=$('#book-form',root);if(form){form.elements.isbn.value=match.rawValue;const status=$('#camera-status',root);if(status)status.textContent=`ISBN ${match.rawValue} scanned locally. Press “Find book details” if you want to request publisher and edition information.`}cameraDetector=null;toast('ISBN scanned on this device. Review before looking it up.');return}}catch{}
    cameraFrame=requestAnimationFrame(scanBarcode)
  }
  async function captureCover() {
    const video=$('#book-camera',root),canvas=$('#book-camera-frame',root),input=$('#book-form',root)?.elements.coverUrl
    if(!video||!canvas||!input||!video.videoWidth)return toast('Start the camera before taking a cover photo.')
    const scale=Math.min(1,1280/video.videoWidth),width=Math.round(video.videoWidth*scale),height=Math.round(video.videoHeight*scale);canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(video,0,0,width,height);input.value=canvas.toDataURL('image/jpeg',.82)
    syncCoverPreview();captureBookDraft();stopCamera();await guessCoverFromPhoto()
  }
  async function handleCoverPhoto(file) {
    if(!file)return
    if(!file.type.startsWith('image/'))return toast('Choose an image of the front cover.')
    if(file.size>18*1024*1024)return toast('Choose an image smaller than 18 MB.')
    try {
      const image=new Image(),url=URL.createObjectURL(file)
      image.src=url;await image.decode();URL.revokeObjectURL(url)
      const canvas=$('#book-camera-frame',root);if(!canvas)return
      const scale=Math.min(1,1500/image.naturalWidth),width=Math.max(1,Math.round(image.naturalWidth*scale)),height=Math.max(1,Math.round(image.naturalHeight*scale))
      canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(image,0,0,width,height)
      const input=$('#book-form',root)?.elements.coverUrl;if(!input)return
      input.value=canvas.toDataURL('image/jpeg',.84);syncCoverPreview();captureBookDraft();await guessCoverFromPhoto()
    } catch { toast('Could not read that photo. Try another cover image.') }
  }
  async function guessCoverFromPhoto() {
    const image=$('#book-form',root)?.elements.coverUrl?.value||bookDraft?.coverUrl||''
    if(!image.startsWith('data:image/'))return toast('Take or choose a cover photo first.')
    captureBookDraft()
    const status=$('#camera-status',root),button=$('[data-action="guess-cover"]',root),capture=$('[data-action="camera-capture"]',root)
    if(button){button.disabled=true;button.textContent='Reading cover…'}
    if(capture)capture.disabled=true
    if(status)status.textContent='Reading the cover on this device. The photo itself will not be uploaded.'
    try {
      const {createWorker}=await import('tesseract.js')
      coverOcrWorker ||= await createWorker('eng')
      const result=await coverOcrWorker.recognize(image,{rotateAuto:true})
      const lines=String(result.data?.text||'').split(/\r?\n/).map(line=>line.replace(/[|]/g,'I').replace(/\s+/g,' ').trim()).filter(line=>line.length>=3&&line.length<=90&&/[A-Za-z]/.test(line)&&!/^\d+$/.test(line))
      const skip=/^(isbn|edition|hardcover|paperback|published|copyright|all rights reserved|printed in|bantam|penguin|harper ?collins|random house|scholastic|simon & schuster|macmillan)$/i
      const candidates=lines.filter(line=>!skip.test(line)&&!/^\d{4}$/.test(line))
      const guess=candidates.find(line=>line.split(/\s+/).length>=2)||candidates[0]
      if(!guess)throw new Error('I could not read a title. Try a clearer, straight-on photo or enter the title yourself.')
      const input=$('#lookup-title',root);if(input)input.value=guess.slice(0,160)
      if(status)status.textContent=`I read “${guess}” from the cover. Searching book records now; the photo stays here.`
      toast(`Cover text found: ${guess}`)
      coverGuessMode=true
      await lookupBook()
    } catch(error) {
      if(status)status.textContent=error.message||'Cover text recognition could not start. You can type the title or scan the ISBN instead.'
      if(error.message?.startsWith('I could not read'))toast(error.message)
      else toast('Cover reading did not work. Check your connection once for the OCR engine, or enter the title manually.')
    } finally {
      coverGuessMode=false
      if(button&&button.isConnected){button.disabled=false;button.textContent='Try title from photo'}
      if(capture&&capture.isConnected)capture.disabled=!cameraStream
    }
  }
  function stopCamera() {
    if(cameraFrame)cancelAnimationFrame(cameraFrame);cameraFrame=0;cameraDetector=null
    if(cameraStream){cameraStream.getTracks().forEach(track=>track.stop());cameraStream=null}
    const video=$('#book-camera',root);if(video){video.pause();video.srcObject=null;video.hidden=true}
    const capture=$('[data-action="camera-capture"]',root);if(capture)capture.disabled=true
  }
  function updateClock(){
    const el=$('#timer-clock',root);if(!el)return
    const sec=elapsed+Math.floor((Date.now()-timerStart)/1000)
    if(timerGoal&&timerStart&&sec>=timerGoal){clearInterval(timerInterval);timerStart=0;if(timerBreak){timerBreak=false;timerGoal=0;elapsed=0;timerComplete=false;toast('Your five-minute break is complete.');render();return}elapsed=timerGoal;timerGoal=0;timerComplete=true;toast('Focus block complete. Save the session or take a short break.');render();return}
    const shown=timerGoal?Math.max(0,timerGoal-sec):sec
    el.textContent=`${String(Math.floor(shown/3600)).padStart(2,'0')}:${String(Math.floor(shown%3600/60)).padStart(2,'0')}:${String(shown%60).padStart(2,'0')}`
  }  function checkReminder(){if(!state.reminderTime||!('Notification'in window)||Notification.permission!=='granted'||document.visibilityState!=='visible')return;const now=new Date();const stamp=`${today()} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;if(now.getHours()===Number(state.reminderTime.split(':')[0])&&now.getMinutes()===Number(state.reminderTime.split(':')[1])&&reminderTick!==stamp){reminderTick=stamp;new Notification('A little reading time?',{body:`${state.buddyName} saved your place. Even one page counts.`,icon:'./book-mark.svg'})}}

  render();syncWidget()
  setInterval(checkReminder,30000)
  if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./service-worker.js').catch(()=>{})
  window.addEventListener('focus',syncWidget)
  // Leaving the page is the last chance to record this session without a download.
  window.addEventListener('pagehide',()=>snapshots.snapshot({force:true}))
  window.addEventListener('beforeunload',event=>{if(!storageError)return;event.preventDefault();event.returnValue=''})
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){checkReminder();syncWidget()}})
}
