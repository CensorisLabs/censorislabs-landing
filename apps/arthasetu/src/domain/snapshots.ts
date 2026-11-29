import { createSnapshotKeeper } from '../../../shared/vault.js'
import { FINANCE_VAULT_KEY, PIN_KEY } from './keys.ts'

type Stored = Record<string, string>

/**
 * Copies of the vault as it was just before the next write replaces it.
 *
 * ArthaSetu keeps the whole ledger under one key, encrypted or plain, so the
 * shared ring can capture and restore it without knowing the format: a snapshot
 * carries the ciphertext together with the PIN hash it was written with, which
 * keeps an old copy unlockable after a PIN change.
 */

/** A theme and preferences alone are not a vault; there is nothing to restore. */
const hasVault = (data: Stored) => Boolean(data[FINANCE_VAULT_KEY])

/** What a Restore row can say about itself, so two copies from one minute differ. */
function summarize(data: Stored) {
  const raw = data[FINANCE_VAULT_KEY] || ''
  const lock = data[PIN_KEY] ? 'PIN set' : 'no PIN'
  if (raw.includes('AES-256-GCM')) return `encrypted · ${lock}`
  try {
    const parsed = JSON.parse(raw) as { transactions?: unknown[]; accounts?: unknown[] }
    const transactions = Array.isArray(parsed.transactions) ? parsed.transactions.length : 0
    const accounts = Array.isArray(parsed.accounts) ? parsed.accounts.length : 0
    return `${transactions} transaction${transactions === 1 ? '' : 's'} · ${accounts} account${accounts === 1 ? '' : 's'} · ${lock}`
  } catch {
    return `unreadable vault · ${lock}`
  }
}

/** A copy written before the PIN existed would take the app lock with it. */
const warn = (data: Stored) => (data[PIN_KEY] ? '' : 'This copy was taken before your PIN was set')

export const financeSnapshots = createSnapshotKeeper({
  appId: 'arthasetu',
  hasData: hasVault,
  describe: summarize,
  warn,
})
