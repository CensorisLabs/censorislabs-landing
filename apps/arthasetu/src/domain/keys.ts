/**
 * Storage keys shared by the vault, its snapshot ring and the security
 * screen. Kept apart from vault.ts so the snapshot keeper can name them
 * without importing the module that imports it.
 */
export const FINANCE_VAULT_KEY = 'arthasetu-finance-vault'
export const PIN_KEY = 'arthasetu-pin'
