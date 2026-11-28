/** A reviewed statement row, as the import sheet hands it over. */
export type ImportDraft = {
  date: string
  merchant: string
  category: string
  amount: number
  type: 'income' | 'expense'
  account: string
}

export type ImportedRow = ImportDraft & { id: number }

/** Build the rows an import adds. Ids are assigned from `baseId` upwards, so a
 * batch can be found and removed later without touching older transactions. */
export function createImportBatch<T extends { id: number }>(existing: readonly T[], drafts: readonly ImportDraft[], baseId: number) {
  const created: ImportedRow[] = drafts.map((draft, index) => ({ ...draft, id: baseId + index }))
  const ledger = [...created, ...existing]
  return { created, ledger, ids: created.map(row => row.id) }
}

/** Remove one imported batch. Anything else in the ledger is returned
 * untouched and in the same order, so undo restores the previous state. */
export function removeImportBatch<T extends { id: number }>(ledger: readonly T[], ids: readonly number[]): T[] {
  const remove = new Set(ids)
  return ledger.filter(row => !remove.has(row.id))
}
