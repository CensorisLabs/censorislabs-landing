import test from 'node:test'
import assert from 'node:assert/strict'
import { fingerprint, formatBytes, makeSnapshot, snapshotAge, verifySnapshot } from '../src/lib/snapshots.js'

const payload = {
  app: 'censoris-absolute-cal',
  version: 2,
  exportedAt: '2026-12-01T00:00:00.000Z',
  data: {
    version: 2,
    profiles: [{ id: 'profile-one', name: 'You' }],
    logs: {},
  },
}

test('a snapshot carries a matching fingerprint and can be verified', () => {
  const record = makeSnapshot(payload, 'manual')
  assert.equal(record.storage, 'indexeddb')
  assert.ok(record.bytes > 0)
  assert.equal(record.fingerprint, fingerprint(record.payload))

  const check = verifySnapshot(record)
  assert.equal(check.ok, true)
  assert.equal(check.payload.data.profiles[0].id, 'profile-one')
})

test('tampered or structurally invalid snapshots fail verification', () => {
  const record = makeSnapshot(payload, 'manual')
  const tampered = { ...record, payload: record.payload.replace('profile-one', 'profile-two') }
  const tamperedCheck = verifySnapshot(tampered)
  assert.equal(tamperedCheck.ok, false)
  assert.match(tamperedCheck.reason, /fingerprint/i)

  const empty = makeSnapshot(JSON.stringify({ data: { version: 2, profiles: [] } }), 'manual')
  const emptyCheck = verifySnapshot(empty)
  assert.equal(emptyCheck.ok, false)
  assert.match(emptyCheck.reason, /complete/i)
})

test('backup metadata is readable without exposing the snapshot', () => {
  assert.equal(formatBytes(0), '0 B')
  assert.equal(formatBytes(2048), '2.0 KB')
  assert.equal(snapshotAge(Date.now()), 'just now')
  assert.equal(snapshotAge(Date.now() - 2 * 60 * 1000), '2 min ago')
  assert.equal(snapshotAge(Date.now() - 26 * 60 * 60 * 1000), 'yesterday')
})
