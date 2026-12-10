const KIND = 'encrypted-backup'
const FORMAT_VERSION = 1
const PBKDF2_ITERATIONS = 210000
const MIN_ITERATIONS = 10000
const MAX_ITERATIONS = 1000000
const SALT_BYTES = 16
const IV_BYTES = 12

function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk))
  }
  return btoa(binary)
}

function base64ToBytes(value) {
  try {
    const binary = atob(value)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
    return bytes
  } catch {
    throw new Error('The backup is damaged: invalid encoding.')
  }
}

function webCrypto() {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('Encrypted backups are not available on this device. Use a plain JSON backup instead.')
  return subtle
}

async function deriveKey(password, salt, iterations) {
  const subtle = webCrypto()
  const material = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export function isEncryptedBackup(value) {
  return Boolean(value && typeof value === 'object' && value.kind === KIND)
}

export async function encryptBackup(payload, password, { iterations = PBKDF2_ITERATIONS } = {}) {
  const secret = String(password || '')
  if (secret.length < 8) throw new Error('Use a password with at least 8 characters.')
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) {
    throw new Error('Invalid encryption settings.')
  }
  const subtle = webCrypto()
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await deriveKey(secret, salt, iterations)
  const plaintext = new TextEncoder().encode(JSON.stringify(payload))
  const ciphertext = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext))
  return {
    app: 'censoris-absolute-cal',
    kind: KIND,
    version: FORMAT_VERSION,
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(ciphertext),
    encryptedAt: new Date().toISOString(),
  }
}

export async function decryptBackup(envelope, password) {
  if (!isEncryptedBackup(envelope) || envelope.version !== FORMAT_VERSION) throw new Error('This is not an AbsoluteCal encrypted backup.')
  if (envelope.algorithm !== 'AES-GCM' || envelope.kdf !== 'PBKDF2-SHA256') throw new Error('Unsupported backup encryption.')
  const iterations = Number(envelope.iterations)
  if (!Number.isInteger(iterations) || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) throw new Error('The backup contains invalid encryption settings.')
  const secret = String(password || '')
  if (!secret) throw new Error('Enter the password for this encrypted backup.')

  const salt = base64ToBytes(envelope.salt)
  const iv = base64ToBytes(envelope.iv)
  if (salt.length !== SALT_BYTES || iv.length !== IV_BYTES) throw new Error('The backup is damaged: invalid encryption header.')

  const key = await deriveKey(secret, salt, iterations)
  let plaintext
  try {
    plaintext = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, base64ToBytes(envelope.ciphertext))
  } catch {
    throw new Error('Wrong password, or the encrypted backup is damaged.')
  }
  let payload
  try {
    payload = JSON.parse(new TextDecoder().decode(plaintext))
  } catch {
    throw new Error('The decrypted backup is not valid JSON.')
  }
  if (!payload?.data || payload.data.version !== 2) throw new Error('The decrypted file is not a complete AbsoluteCal backup.')
  return payload
}
