/** Types for apps/shared/vault.js, which plain-JS apps import as-is. */

export interface VaultSnapshotSummary {
  at: number
  bytes: number
  keys: number
}

export interface VaultOptions {
  appId: string
  storage?: Storage | null
  keep?: number
  quota?: number
  reserve?: number
  maxBytes?: number
  now?: () => number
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
  snapshots(): VaultSnapshotSummary[]
  restore(index: number): VaultRestoreReport
  exportBackup(): { app: string; format: string; version: number; exportedAt: string; data: Record<string, string> }
  exportText(): string
  importText(text: string): { keys: number; exportedAt: string }
}

export interface SnapshotKeeper {
  vault: Vault
  snapshot(options?: { force?: boolean }): VaultSnapshotSummary | null
  list(): VaultSnapshotSummary[]
  restore(index: number): VaultRestoreReport
}

export declare const VAULT_PREFIX: string
export declare function createVault(options: VaultOptions): Vault
export declare function createSnapshotKeeper(options: SnapshotKeeperOptions): SnapshotKeeper
