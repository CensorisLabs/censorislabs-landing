import test from 'node:test'
import assert from 'node:assert/strict'
import { decryptBackup, encryptBackup, isEncryptedBackup } from '../src/lib/crypto-backup.js'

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

const password = 'correct horse battery'
const options = { iterations: 10000 }

test('an encrypted backup round-trips without exposing the diary', async () => {
  const envelope = await encryptBackup(payload, password, options)
  assert.equal(isEncryptedBackup(envelope), true)
  assert.equal(envelope.algorithm, 'AES-GCM')
  assert.equal(envelope.kdf, 'PBKDF2-SHA256')
  assert.equal(JSON.stringify(envelope).includes('profile-one'), false)

  const restored = await decryptBackup(envelope, password)
  assert.deepEqual(restored, payload)
})

test('a wrong password or tampered ciphertext is rejected', async () => {
  const envelope = await encryptBackup(payload, password, options)
  await assert.rejects(() => decryptBackup(envelope, 'wrong password'), /Wrong password/i)

  const tampered = { ...envelope, ciphertext: `${envelope.ciphertext.slice(0, -4)}AAAA` }
  await assert.rejects(() => decryptBackup(tampered, password), /Wrong password|damaged/i)
})

test('short passwords and unsafe encryption settings are refused', async () => {
  await assert.rejects(() => encryptBackup(payload, 'short', options), /at least 8/i)
  await assert.rejects(() => encryptBackup(payload, password, { iterations: 999 }), /Invalid encryption settings/i)
  await assert.rejects(() => decryptBackup({ kind: 'encrypted-backup', version: 1 }, password), /Unsupported|invalid/i)
})
