/** Types for apps/shared/vault.js, which plain-JS apps import as-is. */

export interface VaultSnapshotSummary {
  at: number
  bytes: number
  keys: number
}

/** A copy as the Restore list sees it: where it sits, and what it holds. */
export interface VaultSnapshotListing extends VaultSnapshotSummary {
  /** Position in the stored ring, which is what restore() takes. */
  index: number
  summary: string
  warning: string
}

export interface VaultOptions {
  appId: string
  storage?: Storage | null
  keep?: number
  quota?: number
  reserve?: number
  maxBytes?: number
  now?: () => number
  /** Whether this state is worth copying; a theme-only state has nothing to restore. */
  hasData?: (data: Record<string, string>) => boolean
  /** One short phrase for the Restore row, e.g. "3 entries · locked". */
  describe?: (data: Record<string, string>) => string
  /** A caveat about restoring this copy, e.g. that it predates the app lock. */
  warn?: (data: Record<string, string>) => string | null | undefined
}

export interface VaultRestoreReport {
  keys: number
  at: number
}

export interface SnapshotKeeperOptions extends Omit<VaultOptions, 'appId'> {
  appId: string
  /** Least time between automatic snapshots. */
  gap?: number
}

export interface Vault {
  appId: string
  available: boolean
  capture(): Record<string, string>
  snapshot(): VaultSnapshotSummary | null
  snapshots(): VaultSnapshotListing[]
  restore(index: number): VaultRestoreReport
  exportBackup(): { app: string; format: string; version: number; exportedAt: string; data: Record<string, string> }
  exportText(): string
  importText(text: string): { keys: number; exportedAt: string }
}

export interface SnapshotKeeper {
  vault: Vault
  snapshot(options?: { force?: boolean }): VaultSnapshotSummary | null
  list(): VaultSnapshotListing[]
  restore(index: number): VaultRestoreReport
}

export declare const VAULT_PREFIX: string
export declare function createVault(options: VaultOptions): Vault
export declare function createSnapshotKeeper(options: SnapshotKeeperOptions): SnapshotKeeper
