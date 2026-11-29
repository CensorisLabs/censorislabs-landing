import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, addMonths, diffDays, monthGrid, monthKey, parseISO, startOfWeek, weekdayName } from '../src/lib/dates.js'
import { buddyMood, buddyLine, computeStreaks, finishedInYear, lastDays, levelInfo, minutesBetween, readingDates, totals, xpOf } from '../src/lib/stats.js'
import { booksCSV, csvCell, notesCSV, quotesCSV, sessionsCSV, toCSV } from '../src/lib/csv.js'

// 2026-11-29 is a Sunday; 2026-02-01 is a Sunday too.
const TODAY = '2026-11-29'

test('calendar dates survive month, leap-year and DST boundaries', () => {
  assert.equal(addDays('2024-02-28', 1), '2024-02-29')
  assert.equal(addDays('2024-02-29', 1), '2024-03-01')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2026-01-01', -1), '2025-12-31')
  assert.equal(diffDays('2026-03-07', '2026-03-09'), 2, 'a spring-forward day is still one calendar day')
  assert.equal(diffDays('2026-11-09', '2026-11-08'), -1)
  assert.deepEqual(addMonths(2026, 11, 1), { year: 2027, month: 0 })
  assert.deepEqual(addMonths(2026, 0, -1), { year: 2025, month: 11 })
  assert.equal(monthKey('2026-11-29'), '2026-11')
})

test('dates are validated rather than guessed', () => {
  assert.equal(parseISO('2026-02-30'), null)
  assert.equal(parseISO('2026-2-3'), null)
  assert.equal(parseISO('29-11-2026'), null)
  assert.ok(parseISO('2026-02-29') === null, '2026 is not a leap year')
  assert.ok(parseISO('2024-02-29') instanceof Date)
})

test('a week starts where the reader says it does', () => {
  assert.equal(startOfWeek(TODAY, 1), '2026-11-23')
  assert.equal(startOfWeek(TODAY, 0), TODAY)
  assert.equal(startOfWeek('2026-11-23', 1), '2026-11-23')
  assert.equal(weekdayName(0), 'Sun')
  assert.equal(weekdayName(6), 'Sat')
})

test('the month grid covers every day of the month in whole weeks', () => {
  const february = monthGrid(2026, 1)
  assert.equal(february[0][0], '2026-01-26', 'Monday-start February 2026 opens on the last Monday of January')
  assert.equal(february.at(-1).at(-1), '2026-03-01')
  assert.ok(february.every(week => week.length === 7))
  const dates = february.flat()
  for (let day = 1; day <= 28; day++) assert.ok(dates.includes(`2026-02-${String(day).padStart(2, '0')}`), `missing ${day} February`)
  assert.equal(monthGrid(2026, 1, 0)[0][0], '2026-02-01', 'Sunday-start opens on the 1st')
  assert.equal(monthGrid(2026, 7).length, 6, 'August 2026 needs six rows')
  assert.ok(monthGrid(2026, 7).flat().every(iso => parseISO(iso)), 'every cell is a real date')
})

test('streaks count only real reading days and ignore the future', () => {
  assert.deepEqual(computeStreaks(new Set(), TODAY), { current: 0, longest: 0, readToday: false, lastReadDate: null, atRisk: false })
  const todayOnly = computeStreaks(new Set([TODAY]), TODAY)
  assert.equal(todayOnly.current, 1)
  assert.equal(todayOnly.readToday, true)
  assert.equal(todayOnly.atRisk, false)
  const yesterday = computeStreaks(new Set(['2026-11-28']), TODAY)
  assert.equal(yesterday.current, 1, 'a streak read yesterday is still alive')
  assert.equal(yesterday.atRisk, true)
  const future = computeStreaks(new Set(['2026-12-05']), TODAY)
  assert.equal(future.current, 0)
  assert.equal(future.lastReadDate, null, 'a future date is not a reading day')
  const long = computeStreaks(new Set(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-27', '2026-11-28', TODAY]), TODAY)
  assert.equal(long.current, 3)
  assert.equal(long.longest, 3)
  assert.equal(long.lastReadDate, TODAY)
})

test('only sessions with pages or minutes count as a reading day', () => {
  const sessions = [
    { date: '2026-11-27', pages: 12, minutes: 30 },
    { date: '2026-11-28', pages: 0, minutes: 0 },
    { date: '2026-11-29', pages: 0, minutes: 15 },
  ]
  assert.equal(readingDates(sessions).size, 2)
  assert.equal(computeStreaks(readingDates(sessions), TODAY).current, 1)
  assert.equal(minutesBetween(sessions, '2026-11-27', '2026-11-30'), 45)
  assert.deepEqual(totals({ sessions, books: [{ status: 'finished' }, { status: 'reading' }] }), { pages: 12, minutes: 45, sessions: 3, finished: 1, readingDays: 2 })
})

test('the last n days are calendar days, including the empty ones', () => {
  assert.deepEqual(lastDays([], TODAY, 0), [])
  const days = lastDays([{ date: TODAY, minutes: 20, pages: 10 }, { date: TODAY, minutes: 5, pages: 2 }], TODAY, 3)
  assert.equal(days.length, 3)
  assert.deepEqual(days.at(-1), { date: TODAY, minutes: 25, pages: 12 })
  assert.deepEqual(days[0], { date: '2026-11-27', minutes: 0, pages: 0 })
})

test('levels advance on a square curve and never overshoot their band', () => {
  assert.equal(levelInfo(0).level, 1)
  assert.equal(levelInfo(59).level, 1)
  assert.equal(levelInfo(59).progress < 1, true)
  const atTwo = levelInfo(60)
  assert.equal(atTwo.level, 2)
  assert.equal(atTwo.progress, 0)
  assert.equal(atTwo.floorXp, 60)
  assert.equal(atTwo.nextXp, 240)
  for (const xp of [0, 1, 59, 60, 61, 239, 240, 1000, 100000]) {
    const info = levelInfo(xp)
    assert.ok(info.progress >= 0 && info.progress < 1, `progress out of band at ${xp}`)
    assert.ok(info.floorXp <= xp && xp < info.nextXp, `xp ${xp} outside level band ${info.floorXp}-${info.nextXp}`)
  }
  assert.equal(levelInfo(1e9).title, 'Legend of the Stacks', 'titles cap instead of running out')
})

test('XP comes only from pages, minutes and finished books', () => {
  assert.equal(xpOf({ pages: 100, minutes: 61, finished: 2 }), 330)
  assert.equal(xpOf({ pages: 0, minutes: 1, finished: 0 }), 0, 'half a minute rounds down')
  assert.equal(xpOf({ pages: 0, minutes: 2, finished: 0 }), 1)
})

test('the buddy reacts to the log, not to the clock', () => {
  assert.equal(buddyMood({ streaks: computeStreaks(new Set(), TODAY), today: TODAY, planDoneToday: false }), 'curious')
  assert.equal(buddyMood({ streaks: computeStreaks(new Set([TODAY]), TODAY), today: TODAY, planDoneToday: false }), 'happy')
  assert.equal(buddyMood({ streaks: computeStreaks(new Set([TODAY]), TODAY), today: TODAY, planDoneToday: true }), 'ecstatic')
  assert.equal(buddyMood({ streaks: computeStreaks(new Set(['2026-11-28']), TODAY), today: TODAY, planDoneToday: false }), 'content')
  assert.equal(buddyMood({ streaks: computeStreaks(new Set(['2026-11-26']), TODAY), today: TODAY, planDoneToday: false }), 'sleepy')
  assert.equal(buddyMood({ streaks: computeStreaks(new Set(['2026-11-20']), TODAY), today: TODAY, planDoneToday: false }), 'lonely')
  assert.match(buddyLine({ name: 'Pip', mood: 'curious', streaks: computeStreaks(new Set(), TODAY), today: TODAY, pagesToday: 0, weekMins: 0, weeklyGoal: 0 }), /Pip/)
  assert.match(buddyLine({ name: 'Pip', mood: 'sleepy', streaks: computeStreaks(new Set(['2026-11-26']), TODAY), today: TODAY, pagesToday: 0, weekMins: 0, weeklyGoal: 0 }), /3 days/)
})

test('finishedInYear matches the stored date prefix', () => {
  const books = [
    { status: 'finished', finishedAt: '2026-02-01' },
    { status: 'finished', finishedAt: '2025-12-31' },
    { status: 'reading', finishedAt: '2026-05-05' },
  ]
  assert.equal(finishedInYear(books, 2026).length, 1)
  assert.equal(finishedInYear(books, 2025).length, 1)
})

test('CSV cells are quoted and guarded against formula injection', () => {
  assert.equal(csvCell(null), '')
  assert.equal(csvCell('plain'), 'plain')
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)")
  assert.equal(csvCell('+91 90000'), "'+91 90000")
  assert.equal(csvCell('-5'), "'-5", 'text that looks like a formula is defused')
  assert.equal(csvCell(-5), '-5', 'a real number stays a number')
  assert.equal(csvCell('he said "hi", ok'), '"he said ""hi"", ok"')
  assert.equal(csvCell('a\nb'), '"a\nb"')
  assert.equal(toCSV([{ label: 'A', key: 'a' }], []), 'A\r\n')
})

test('exports survive books and notes with missing optional fields', () => {
  const state = {
    books: [{ id: 'b1', title: 'Bare minimum', author: '', status: 'reading' }],
    sessions: [{ date: '2026-11-29', bookId: 'b1', pages: 5, minutes: 10 }],
    notes: [{ bookId: 'b1', text: 'A note' }],
    quotes: [{ bookId: 'b1', text: 'A quote' }],
  }
  const books = booksCSV(state)
  assert.match(books, /Bare minimum/)
  assert.match(books, /^Title,Author/m)
  assert.match(sessionsCSV(state), /Bare minimum,5,10/)
  assert.match(notesCSV(state), /A note/)
  assert.match(quotesCSV(state), /A quote/)
})

test('exports keep the full field list and one row per record', () => {
  const state = {
    books: [{ id: 'b1', title: 'Book', author: 'A', status: 'finished', tags: ['classics', 'owned'], rating: 4, favorite: true, loan: { status: 'lent', person: 'Ravi', dueDate: '2026-12-01' }, plan: { difficulty: 'easy', startDate: '2026-11-01', days: [{ date: '2026-11-30' }] } }],
    sessions: [], notes: [], quotes: [],
  }
  const rows = booksCSV(state).trim().split('\r\n')
  assert.equal(rows.length, 2)
  assert.match(rows[1], /classics; owned/)
  assert.match(rows[1], /lent,Ravi,2026-12-01/)
  assert.match(rows[1], /easy,2026-11-01,2026-11-30/)
  assert.equal(rows[0].split(',').length, 28, 'header keeps every exported column')
})
