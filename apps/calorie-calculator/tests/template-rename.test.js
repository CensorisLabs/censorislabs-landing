import test from 'node:test'
import assert from 'node:assert/strict'

const storage = new Map()
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key),
  clear: () => storage.clear(),
}
globalThis.window = { dispatchEvent() {} }

const { saveTemplate, renameTemplate, getProfile } = await import('../src/lib/store.js')

test('renameTemplate changes the name and rejects blanks', () => {
  const profile = getProfile()
  profile.templates = []
  const template = saveTemplate('Lunch bowl', 'lunch', [])
  assert.equal(profile.templates[0].name, 'Lunch bowl')

  assert.equal(renameTemplate(template.id, 'Protein lunch'), true)
  assert.equal(profile.templates[0].name, 'Protein lunch')

  assert.equal(renameTemplate(template.id, '   '), false)
  assert.equal(profile.templates[0].name, 'Protein lunch')

  assert.equal(renameTemplate('nope', 'x'), false)
})
