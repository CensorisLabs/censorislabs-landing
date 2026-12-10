import test from 'node:test'
import assert from 'node:assert/strict'

const storage = new Map()
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
  clear: () => storage.clear(),
}
const frames = []
globalThis.window = { dispatchEvent() {}, scrollTo() {} }
globalThis.requestAnimationFrame = callback => { frames.push(callback); return frames.length }

const { bindRenderer, refresh, go, setDate } = await import('../src/lib/runtime.js')

function flush() {
  const queued = frames.splice(0, frames.length)
  for (const frame of queued) frame(0)
}

test('several refreshes in one turn paint once on the next frame', () => {
  let renders = 0
  bindRenderer(() => { renders += 1 })
  refresh(); refresh(); refresh()
  assert.equal(renders, 0)
  flush()
  assert.equal(renders, 1)
})

test('a later turn paints again', () => {
  let renders = 0
  bindRenderer(() => { renders += 1 })
  refresh()
  flush()
  refresh()
  flush()
  assert.equal(renders, 2)
})

test('navigation and date changes share the same frame budget', () => {
  let renders = 0
  bindRenderer(() => { renders += 1 })
  go('diary')
  setDate('2026-01-02')
  refresh()
  assert.equal(renders, 0)
  flush()
  assert.equal(renders, 1)
})
