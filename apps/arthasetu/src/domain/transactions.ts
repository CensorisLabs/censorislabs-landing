export type TransactionType = 'income' | 'expense'
export type PeriodTransaction = { date: string; amount: number; type: TransactionType }
export type ParsedBankSms = {
  merchant: string
  amount: number
  category: string
  date: string | null
  type: TransactionType
  account: string
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function makeDateKey(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || year < 1900 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Parse only explicit, supported date formats; never guess a local timezone. */
export function parseTransactionDate(value: unknown): string | null {
  const raw = String(value ?? '').trim()
  let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (match) return makeDateKey(Number(match[1]), Number(match[2]), Number(match[3]))

  match = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/)
  if (match) {
    const shortYear = Number(match[3])
    const year = match[3].length === 2 ? (shortYear >= 70 ? 1900 + shortYear : 2000 + shortYear) : shortYear
    return makeDateKey(year, Number(match[2]), Number(match[1]))
  }

  match = raw.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/)
  if (match) {
    const month = MONTHS.findIndex(name => name.toLowerCase() === match![2].slice(0, 3).toLowerCase()) + 1
    return makeDateKey(Number(match[3]), month, Number(match[1]))
  }
  return null
}

export function localDateInput(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function currentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function transactionMonthKey(date: unknown): string | null {
  return parseTransactionDate(date)?.slice(0, 7) ?? null
}

export function formatMonthLabel(monthKey: string): string {
  const match = String(monthKey).match(/^(\d{4})-(\d{2})$/)
  if (!match) return 'Choose period'
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 15, 12))
  if (date.getUTCMonth() + 1 !== Number(match[2])) return 'Choose period'
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
}

export function formatTransactionDate(value: string): string {
  const key = parseTransactionDate(value)
  if (!key) return value
  const [year, month, day] = key.split('-').map(Number)
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day, 12)))
}

/** Convert a rupee amount to integer paise, preserving decimal-input accuracy. */
export function toMinorUnits(value: number | string): number | null {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER / 100) return null
    const units = Math.round(value * 100)
    return Number.isSafeInteger(units) ? units : null
  }
  const raw = String(value).trim().replaceAll(',', '')
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null
  const [whole, fraction = ''] = raw.split('.')
  try {
    const units = BigInt(whole) * 100n + BigInt((fraction + '00').slice(0, 2))
    return units <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(units) : null
  } catch {
    return null
  }
}

export function fromMinorUnits(value: number): number {
  if (!Number.isSafeInteger(value)) return 0
  return value / 100
}

/** Exact to the paise for the selected local report month. */
export function periodTotals(transactions: readonly PeriodTransaction[], monthKey: string): { income: number; expenses: number; net: number } {
  let incomeMinor = 0
  let expenseMinor = 0
  for (const transaction of transactions) {
    if (transactionMonthKey(transaction.date) !== monthKey) continue
    const amount = toMinorUnits(transaction.amount)
    if (amount === null) continue
    if (transaction.type === 'income') incomeMinor += amount
    else if (transaction.type === 'expense') expenseMinor += amount
  }
  return {
    income: fromMinorUnits(incomeMinor),
    expenses: fromMinorUnits(expenseMinor),
    net: fromMinorUnits(incomeMinor - expenseMinor),
  }
}

/** Fail-closed offline parser: returns data for review, not an auto-posted transaction. */
export function parseBankSms(text: string): ParsedBankSms | null {
  const body = String(text ?? '').trim()
  if (!body || body.length > 5000) return null
  const credit = /\b(?:credited|credit\s+of|received|deposited)\b/i.exec(body)
  const debit = /\b(?:debited|debit\s+of|spent|paid|withdrawn|purchase(?:d)?|transferred\s+to)\b/i.exec(body)
  if (Boolean(credit) === Boolean(debit)) return null
  const directionAt = (credit || debit)!.index
  const currency = /\b(?:INR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/gi
  const amounts = [...body.matchAll(currency)]
    .filter(match => match.index !== undefined && Math.abs(match.index - directionAt) <= 160)
    .sort((a, b) => Math.abs((a.index || 0) - directionAt) - Math.abs((b.index || 0) - directionAt))
  if (!amounts.length) return null
  const paise = toMinorUnits(amounts[0][1])
  if (paise === null || paise <= 0) return null

  const dateText = body.match(/\b(?:on|dated)\s+(\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})\b/i)?.[1]
  const merchant = body.match(/\b(?:at|to)\s+([^.\n]+)/i)?.[1]?.trim().slice(0, 100)
  const category = /swiggy|zomato|dining|restaurant|cafe/i.test(body) ? 'Dining'
    : /rent|housing|landlord/i.test(body) ? 'Home'
      : /grocery|supermarket|bigbasket|zepto/i.test(body) ? 'Groceries'
        : 'Other'
  return {
    merchant: merchant || 'Imported bank transaction',
    amount: fromMinorUnits(paise),
    category,
    date: dateText ? parseTransactionDate(dateText) : null,
    type: credit ? 'income' : 'expense',
    account: 'UPI / Bank SMS',
  }
}
