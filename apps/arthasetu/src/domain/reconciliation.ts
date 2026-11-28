import { fromMinorUnits, parseTransactionDate, toMinorUnits } from './transactions.ts'

export type StatementDateFormat = 'ISO' | 'DMY' | 'MDY' | 'YMD'
export type SignedAmountConvention = 'negative-expense' | 'positive-expense'
export type ColumnMapping = {
  date: number
  payee: number
  amount: number | null
  debit: number | null
  credit: number | null
  account: number | null
  category: number | null
}
export type StatementTransaction = {
  id: string | number
  merchant: string
  category: string
  date: string
  amount: number
  type: 'income' | 'expense'
  account: string
}
export type TransactionDraft = Omit<StatementTransaction, 'id'>
export type ImportPreviewRow = {
  rowNumber: number
  status: 'ready' | 'duplicate' | 'error'
  message: string
  draft: TransactionDraft | null
  matches: StatementTransaction[]
}

export function parseCsvText(input: string): string[][] {
  const text = String(input ?? '').replace(/^\uFEFF/, '')
  if (text.length > 10_000_000) throw new Error('CSV is larger than the 10 MB local-import limit.')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1 }
      else if (char === '"') quoted = false
      else cell += char
      continue
    }
    if (char === '"' && cell.length === 0) { quoted = true; continue }
    if (char === '"') throw new Error('CSV contains a quote outside a quoted field.')
    if (char === ',') { row.push(cell); cell = ''; continue }
    if (char === '\n' || char === '\r') {
      row.push(cell); cell = ''
      if (row.some(value => value.trim() !== '')) rows.push(row)
      row = []
      if (char === '\r' && text[i + 1] === '\n') i += 1
      if (rows.length > 10_001) throw new Error('CSV exceeds the 10,000-row local-import limit.')
      continue
    }
    cell += char
  }
  if (quoted) throw new Error('CSV ends inside a quoted field.')
  if (cell.length || row.length) { row.push(cell); if (row.some(value => value.trim() !== '')) rows.push(row) }
  if (!rows.length) throw new Error('CSV is empty.')
  if (rows.length > 10_001) throw new Error('CSV exceeds the 10,000-row local-import limit.')
  return rows
}

export function normalisePayee(value: string): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)
}

export function payeeKey(value: string): string {
  return normalisePayee(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function parseStatementDate(value: string, format: StatementDateFormat): string | null {
  const raw = String(value ?? '').trim()
  if (format === 'ISO') return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? parseTransactionDate(raw) : null
  const parts = raw.match(/^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})$/)
  if (!parts) return null
  const first = Number(parts[1]), second = Number(parts[2]), third = Number(parts[3])
  const yearOf = (input: string) => input.length === 2 ? (Number(input) >= 70 ? 1900 + Number(input) : 2000 + Number(input)) : Number(input)
  let year = 0, month = 0, day = 0
  if (format === 'DMY') { day = first; month = second; year = yearOf(parts[3]) }
  else if (format === 'MDY') { month = first; day = second; year = yearOf(parts[3]) }
  else { year = yearOf(parts[1]); month = second; day = third }
  if (year < 1900 || year > 2099) return null
  return parseTransactionDate(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`)
}

function parseSignedMinorUnits(value: string): number | null {
  let raw = String(value ?? '').trim().replace(/^(?:INR|Rs\.?|₹)\s*/i, '').replace(/\s/g, '')
  if (/^\(.*\)$/.test(raw)) raw = `-${raw.slice(1, -1)}`
  const negative = raw.startsWith('-')
  const unsigned = raw.replace(/^[+-]/, '')
  const amount = toMinorUnits(unsigned)
  return amount === null ? null : negative ? -amount : amount
}

function dayDistance(a: string, b: string): number {
  const parse = (value: string) => {
    const [year, month, day] = value.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round(Math.abs(parse(a) - parse(b)) / 86_400_000)
}

function payeeCouldMatch(left: string, right: string): boolean {
  const a = new Set(payeeKey(left).split(' ').filter(token => token.length >= 3))
  const b = new Set(payeeKey(right).split(' ').filter(token => token.length >= 3))
  if (!a.size || !b.size) return false
  const overlap = [...a].filter(token => b.has(token)).length
  return overlap > 0 && overlap / Math.min(a.size, b.size) >= 0.5
}

function duplicateKey(item: TransactionDraft): string {
  return [item.account, item.date, item.type, toMinorUnits(item.amount), payeeKey(item.merchant)].join('|')
}

export function previewStatementRows(
  rows: readonly string[][],
  mapping: ColumnMapping,
  dateFormat: StatementDateFormat,
  existing: readonly StatementTransaction[] = [],
  amountConvention: SignedAmountConvention = 'negative-expense',
  firstRowNumber = 2,
): ImportPreviewRow[] {
  const seen = new Set<string>()
  return rows.map((cells, index) => {
    const read = (column: number | null) => column === null ? '' : String(cells[column] ?? '').trim()
    const date = parseStatementDate(read(mapping.date), dateFormat)
    const merchant = normalisePayee(read(mapping.payee))
    const account = normalisePayee(read(mapping.account)) || 'Imported statement'
    const category = normalisePayee(read(mapping.category)) || 'Imported'
    if (!date) return { rowNumber: index + firstRowNumber, status: 'error', message: 'Invalid date for the selected date format.', draft: null, matches: [] }
    if (!merchant) return { rowNumber: index + firstRowNumber, status: 'error', message: 'Payee is empty.', draft: null, matches: [] }

    let amountMinor: number | null = null
    let type: 'income' | 'expense' | null = null
    if (mapping.debit !== null || mapping.credit !== null) {
      const debit = read(mapping.debit) ? parseSignedMinorUnits(read(mapping.debit)) : 0
      const credit = read(mapping.credit) ? parseSignedMinorUnits(read(mapping.credit)) : 0
      if (debit === null || credit === null || (debit !== 0 && credit !== 0)) return { rowNumber: index + firstRowNumber, status: 'error', message: 'Debit and credit cells must be valid, and cannot both be non-zero.', draft: null, matches: [] }
      if (credit !== 0) { amountMinor = Math.abs(credit); type = credit > 0 ? 'income' : 'expense' }
      else if (debit !== 0) { amountMinor = Math.abs(debit); type = debit > 0 ? 'expense' : 'income' }
    } else {
      const signed = mapping.amount === null ? null : parseSignedMinorUnits(read(mapping.amount))
      if (signed !== null && signed !== 0) {
        amountMinor = Math.abs(signed)
        type = amountConvention === 'negative-expense' ? signed < 0 ? 'expense' : 'income' : signed > 0 ? 'expense' : 'income'
      }
    }
    if (amountMinor === null || amountMinor <= 0 || !type) return { rowNumber: index + firstRowNumber, status: 'error', message: 'Enter one positive amount, or one debit/credit value.', draft: null, matches: [] }

    const draft: TransactionDraft = { merchant, amount: fromMinorUnits(amountMinor), type, date, account, category }
    const key = duplicateKey(draft)
    const duplicate = seen.has(key) || existing.some(item => duplicateKey(item) === key)
    seen.add(key)
    const matches = existing
      .filter(item => item.type === type && toMinorUnits(item.amount) === amountMinor && dayDistance(item.date, date!) <= 3 && payeeCouldMatch(item.merchant, merchant))
      .sort((a, b) => (payeeKey(a.merchant) === payeeKey(merchant) ? -1 : 0) - (payeeKey(b.merchant) === payeeKey(merchant) ? -1 : 0) || dayDistance(a.date, date!) - dayDistance(b.date, date!))
      .slice(0, 3)
    return {
      rowNumber: index + firstRowNumber,
      status: duplicate ? 'duplicate' : 'ready',
      message: duplicate ? 'Possible duplicate: not included in commit.' : matches.length ? `Possible match: ${matches.length} existing ledger row${matches.length === 1 ? '' : 's'}; review before import.` : 'No likely existing match.',
      draft,
      matches,
    }
  })
}

export function unmatchedExceptions(preview: readonly ImportPreviewRow[]): ImportPreviewRow[] {
  return preview.filter(row => row.status !== 'ready' || row.matches.length > 0)
}

export function checkStatementBalance(openingBalance: number | string, closingBalance: number | string, preview: readonly ImportPreviewRow[]) {
  const opening = parseSignedMinorUnits(String(openingBalance))
  const closing = parseSignedMinorUnits(String(closingBalance))
  if (opening === null || closing === null) return { valid: false, balanced: false, calculatedMinor: 0, differenceMinor: 0, message: 'Enter valid opening and closing balances.' }
  let delta = 0
  for (const row of preview) {
    if (row.status !== 'ready' || !row.draft) continue
    const amount = toMinorUnits(row.draft.amount)
    if (amount === null) continue
    delta += row.draft.type === 'income' ? amount : -amount
  }
  const calculatedMinor = opening + delta
  const differenceMinor = calculatedMinor - closing
  const balanced = Math.abs(differenceMinor) <= 1
  return {
    valid: true,
    balanced,
    calculatedMinor,
    differenceMinor,
    message: balanced ? 'Opening + net transactions matches the supplied closing balance (within one paisa).' : 'Statement balance does not match. Check the date range, mapped columns, sign convention, and exceptions.',
  }
}
