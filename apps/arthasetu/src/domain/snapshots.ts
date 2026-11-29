import { createSnapshotKeeper } from '../../../shared/vault.js'

/**
 * Copies of the vault as it was just before the next write replaces it.
 *
 * ArthaSetu keeps the whole ledger under one key, encrypted or plain, so the
 * shared ring can capture and restore it without knowing the format: a snapshot
 * carries the ciphertext together with the PIN hash it was written with, which
 * keeps an old copy unlockable after a PIN change.
 */
export const financeSnapshots = createSnapshotKeeper({ appId: 'arthasetu' })
