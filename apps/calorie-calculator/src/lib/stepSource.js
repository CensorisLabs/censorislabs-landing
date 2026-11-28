// Provenance for the one step number each day holds.
//
// A day stores a single count, never a sum of counters, so the app cannot double
// count by construction. What it could do was replace a number someone typed
// with an imported one and then show a count nobody could explain. So every
// write records a source, and imports obey one rule:
//
//   * a number you typed is never replaced by an import — the classic case is a
//     phone left at home, where Health Connect reports 900 and you know you
//     walked 9,000, and re-importing the same file must not undo that;
//   * an automatic counter (phone sensor or Health Connect, which usually reads
//     the same sensor) is replaced only by a larger automatic total, because a
//     whole-day aggregate beats a partial one and nothing is lost;
//   * equal or smaller imports change nothing, so importing twice is safe.
//
// "Legacy" covers days counted before sources were recorded. They behave like an
// automatic count: a typed correction marks the day manual, so it then sticks.

export const STEP_SOURCES = {
  manual: { label: 'Typed by you', note: 'You entered this count, so imports leave it alone.' },
  health: { label: 'Health Connect', note: 'Came from an Apple Health / Health Connect import.' },
  device: { label: 'Device sensor', note: 'Counted by this phone while the app was watching.' },
  legacy: { label: 'Source not recorded', note: 'Logged before the app tracked where steps came from.' },
}

export const IMPORT_STEP_SOURCE = 'health'

const count = value => Math.max(0, Number(value) || 0)

/** The recorded source for a day, or null when there is no step count at all. */
export function stepSourceOf(day) {
  const steps = count(day?.steps)
  if (!steps) return null
  const source = day?.stepSource
  return Object.prototype.hasOwnProperty.call(STEP_SOURCES, source) ? source : 'legacy'
}

export function stepSourceLabel(day) {
  const source = stepSourceOf(day)
  return source ? STEP_SOURCES[source].label : null
}

export function stepSourceNote(day) {
  const source = stepSourceOf(day)
  return source ? STEP_SOURCES[source].note : null
}

/** May an import write this day's step count? Pure so the rule is testable. */
export function shouldImportSteps(day, incoming) {
  const next = Math.round(count(incoming))
  if (next <= 0) return false
  const current = count(day?.steps)
  if (current <= 0) return true
  if (stepSourceOf(day) === 'manual') return false
  return next > current
}

/** What an import did with a step row, for the summary the user reads. */
export function stepImportOutcome(day, incoming) {
  if (shouldImportSteps(day, incoming)) return 'written'
  const current = count(day?.steps)
  if (current <= 0) return 'empty'
  return stepSourceOf(day) === 'manual' ? 'kept' : 'kept-larger'
}
