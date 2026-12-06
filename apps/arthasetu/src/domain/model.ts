// Core ledger model for ArthaSetu. Pure functions only: no React, no DOM,
// no network. Everything here runs on the device and is safe to unit test.

export type TxType = 'income' | 'expense'

export type Tx = {
  id: string
  date: string
  merchant: string
  category: string
  amount: number
  type: TxType
  account: string
  note?: string
}

export type Account = {
  id: string
  name: string
  kind: string
  balance: number
  lastFour: string
  tone: 'green' | 'blue'
}

export type CategoryGroup = 'needs' | 'wants' | 'savings' | 'income'

export type Category = {
  name: string
  group: CategoryGroup
  color?: string
}

export type Holding = {
  id: string
  name: string
  type: string
  invested: number
  value: number
  units?: number
  note?: string
}

export type WatchItem = {
  symbol: string
  name?: string
  prices: Array<{ date: string; close: number }>
  alert?: number
}

export type Settings = {
  name: string
  theme: string
  currency: string
  lowEnd: boolean
  onboarded: boolean
}

export type AppData = {
  transactions: Tx[]
  accounts: Account[]
  holdings: Holding[]
  watchlist: WatchItem[]
  categories: Category[]
  settings: Settings
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const MINUS = '−'

export const DEFAULT_CATEGORIES: Category[] = [
  { name: 'Home', group: 'needs', color: '#526b5e' },
  { name: 'Groceries', group: 'needs', color: '#d18b45' },
  { name: 'Utilities', group: 'needs', color: '#5f8fa8' },
  { name: 'Transport', group: 'needs', color: '#8a7f5c' },
  { name: 'Health', group: 'needs', color: '#4f8f7b' },
  { name: 'Education', group: 'needs', color: '#7a7fb0' },
  { name: 'Insurance', group: 'needs', color: '#9a6f5f' },
  { name: 'Dining', group: 'wants', color: '#d96758' },
  { name: 'Shopping', group: 'wants', color: '#c46f9a' },
  { name: 'Entertainment', group: 'wants', color: '#b87f4a' },
  { name: 'Travel', group: 'wants', color: '#5d9ba6' },
  { name: 'Personal', group: 'wants', color: '#8f7ab5' },
  { name: 'Gifts', group: 'wants', color: '#c08a5a' },
  { name: 'Investments', group: 'savings', color: '#7564b8' },
  { name: 'Savings', group: 'savings', color: '#2e9b78' },
  { name: 'Emergency fund', group: 'savings', color: '#3b8f6e' },
  { name: 'Income', group: 'income', color: '#2e9b78' },
]

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  theme: 'fern',
  currency: 'INR',
  lowEnd: false,
  onboarded: false,
}

export const EMPTY_DATA: AppData = {
  transactions: [],
  accounts: [],
  holdings: [],
  watchlist: [],
  categories: DEFAULT_CATEGORIES,
  settings: DEFAULT_SETTINGS,
}

/** Indian digit grouping: the last three digits, then pairs. */
function groupIndian(digits: string) {
  if (digits.length <= 3) return digits
  const tail = digits.slice(-3)
  const head = digits.slice(0, -3)
  const parts: string[] = []
  let rest = head
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2))
    rest = rest.slice(0, -2)
  }
  if (rest) parts.unshift(rest)
  return `${parts.join(',')},${tail}`
}

export function money(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return '₹0'
  const rounded = digits > 0
    ? Number(value.toFixed(digits))
    : Math.round(value)
  const sign = rounded < 0 ? MINUS : ''
  const absolute = Math.abs(rounded)
  const [whole, fraction] = absolute.toFixed(digits).split('.')
  const grouped = groupIndian(whole)
  return `${sign}₹${grouped}${fraction ? `.${fraction}` : ''}`
}

export function compactMoney(value: number): string {
  if (!Number.isFinite(value)) return '₹0'
  const sign = value < 0 ? MINUS : ''
  const absolute = Math.abs(value)
  if (absolute < 1_000) return money(value)
  if (absolute < 1_00_000) {
    const trimmed = (absolute / 1_000).toFixed(1).replace(/\.0$/, '')
    return `${sign}₹${trimmed}k`
  }
  if (absolute < 1_00_00_000) return `${sign}₹${(absolute / 1_00_000).toFixed(2)} L`
  return `${sign}₹${(absolute / 1_00_00_000).toFixed(2)} Cr`
}

export function percent(ratio: number, digits = 1): string {
  if (!Number.isFinite(ratio)) return '—'
  return `${(ratio * 100).toFixed(digits)}%`
}

const pad = (value: number) => String(value).padStart(2, '0')

export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

function validIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1) return false
  return day <= daysInMonth(year, month)
}

/** Accepts ISO dates, `9 Oct 2026` and `09 September 2026`; otherwise today. */
export function normaliseDate(value: string | undefined): string {
  if (!value) return todayKey()
  const trimmed = String(value).trim()
  if (validIsoDate(trimmed)) return trimmed
  const named = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(trimmed)
  if (named) {
    const day = Number(named[1])
    const monthWord = named[2].toLowerCase()
    const month = MONTH_NAMES.findIndex(name => name.startsWith(monthWord.slice(0, 3)))
    const year = Number(named[3])
    if (month >= 0 && day >= 1 && day <= daysInMonth(year, month + 1)) {
      return `${year}-${pad(month + 1)}-${pad(day)}`
    }
  }
  return todayKey()
}

export function shiftMonth(monthKey: string, delta: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey)
  if (!match) return monthKey
  const year = Number(match[1])
  const month = Number(match[2])
  const shifted = new Date(year, month - 1 + delta, 1)
  return `${shifted.getFullYear()}-${pad(shifted.getMonth() + 1)}`
}

export function monthRange(endMonth: string, count: number): string[] {
  const months: string[] = []
  for (let offset = Math.max(1, count) - 1; offset >= 0; offset -= 1) {
    months.push(shiftMonth(endMonth, -offset))
  }
  return months
}

export function shiftDateKey(dateKey: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) return dateKey
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const shifted = new Date(year, month - 1 + months, 1)
  const targetYear = shifted.getFullYear()
  const targetMonth = shifted.getMonth() + 1
  const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth))
  return `${targetYear}-${pad(targetMonth)}-${pad(targetDay)}`
}

export type MonthTotals = {
  income: number
  expense: number
  net: number
  count: number
  savingsRate: number
}

export function monthTotals(transactions: Tx[], monthKey: string): MonthTotals {
  let income = 0
  let expense = 0
  let count = 0
  for (const transaction of transactions) {
    if (!transaction.date?.startsWith(monthKey)) continue
    count += 1
    if (transaction.type === 'income') income += transaction.amount
    else expense += transaction.amount
  }
  const net = income - expense
  return { income, expense, net, count, savingsRate: income > 0 ? net / income : 0 }
}

export function byCategory(transactions: Tx[]): Array<{ name: string; amount: number }> {
  const sums = new Map<string, number>()
  for (const transaction of transactions) {
    if (transaction.type !== 'expense') continue
    sums.set(transaction.category, (sums.get(transaction.category) || 0) + transaction.amount)
  }
  return [...sums.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
}

export type BudgetGroup = {
  key: Exclude<CategoryGroup, 'income'>
  label: string
  used: number
  cap: number
}

const GROUP_LABEL: Record<Exclude<CategoryGroup, 'income'>, string> = {
  needs: 'Needs',
  wants: 'Wants',
  savings: 'Savings',
}

/** 50/30/20 envelope caps compared with actual spending. */
export function budgetGroups(transactions: Tx[], categories: Category[], income: number): BudgetGroup[] {
  const groupFor = new Map(categories.map(category => [category.name, category.group]))
  const used: Record<Exclude<CategoryGroup, 'income'>, number> = { needs: 0, wants: 0, savings: 0 }
  for (const transaction of transactions) {
    if (transaction.type !== 'expense') continue
    const group = groupFor.get(transaction.category)
    const key = group === 'needs' || group === 'savings' ? group : 'wants'
    used[key] += transaction.amount
  }
  const base = Number.isFinite(income) ? Math.max(0, income) : 0
  const share: Record<Exclude<CategoryGroup, 'income'>, number> = { needs: 0.5, wants: 0.3, savings: 0.2 }
  return (['needs', 'wants', 'savings'] as const).map(key => ({
    key,
    label: GROUP_LABEL[key],
    used: used[key],
    cap: base * share[key],
  }))
}

export type SeriesPoint = { month: string; label: string; income: number; expense: number }

export function monthlySeries(transactions: Tx[], months: string[]): SeriesPoint[] {
  return months.map(month => {
    const totals = monthTotals(transactions, month)
    const monthIndex = Number(month.slice(5, 7)) - 1
    return {
      month,
      label: MONTHS[monthIndex] || month,
      income: totals.income,
      expense: totals.expense,
    }
  })
}

export function accountTotals(accounts: Account[]): { assets: number; liabilities: number; net: number } {
  let assets = 0
  let liabilities = 0
  for (const account of accounts) {
    const balance = Number.isFinite(account.balance) ? account.balance : 0
    if (/credit|loan/i.test(account.kind)) liabilities += balance
    else assets += balance
  }
  return { assets, liabilities, net: assets - liabilities }
}

function csvCell(value: string | number | undefined): string {
  const text = value === undefined || value === null ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Newest first, with RFC 4180 escaping. */
export function csvOf(transactions: Tx[]): string {
  const header = 'date,type,merchant,category,account,amount,note'
  const rows = [...transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .map(transaction => [
      transaction.date,
      transaction.type,
      transaction.merchant,
      transaction.category,
      transaction.account,
      transaction.amount,
      transaction.note,
    ].map(csvCell).join(','))
  return [header, ...rows].join('\n')
}

export type ParsedSms = {
  amount: number
  type: TxType
  merchant: string
  category: string
  date: string
  account?: string
}

const MERCHANT_CATEGORIES: Array<[RegExp, string]> = [
  [/amazon|flipkart|myntra/i, 'Shopping'],
  [/zomato|swiggy|dominos|restaurant|cafe/i, 'Dining'],
  [/uber|ola|irctc|metro/i, 'Transport'],
  [/jio|airtel|bsnl|vi\b/i, 'Utilities'],
  [/bigbasket|blinkit|zepto|grofers/i, 'Groceries'],
]

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function smsDate(text: string): string | null {
  const numeric = /(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(text)
  if (numeric) {
    const day = Number(numeric[1])
    const month = Number(numeric[2])
    const year = Number(numeric[3])
    if (month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)) {
      return `${year}-${pad(month)}-${pad(day)}`
    }
  }
  const named = /(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/.exec(text)
  if (named) {
    const date = normaliseDate(`${named[1]} ${named[2]} ${named[3]}`)
    return date
  }
  return null
}

/** Reads common Indian bank/UPI SMS alerts. Returns null when no amount is present. */
export function parseSms(message: string): ParsedSms | null {
  if (!message) return null
  const amountMatch = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i.exec(message)
  if (!amountMatch) return null
  const amount = Number(amountMatch[1].replaceAll(',', ''))
  if (!Number.isFinite(amount) || amount <= 0) return null

  const income = /\b(credited|credit|received|refund|deposited)\b/i.test(message)
  const type: TxType = income ? 'income' : 'expense'

  const vpa = /\bto\s+(?:vpa\s+)?([\w.+-]+@[\w.-]+)/i.exec(message)
  const at = /\bat\s+([A-Za-z0-9][A-Za-z0-9 .&'-]{1,40}?)(?=\s+on\b|\s+using\b|\.|,|$)/i.exec(message)
  const from = /\bfrom\s+([A-Za-z0-9][A-Za-z0-9 .&'-]{1,40}?)(?=\s+on\b|\s+for\b|\.|,|$)/i.exec(message)
  const merchant = vpa
    ? titleCase(vpa[1])
    : at
      ? at[1].trim().toUpperCase()
      : from
        ? from[1].trim().toUpperCase()
        : 'Unknown'

  const category = income
    ? 'Income'
    : MERCHANT_CATEGORIES.find(([pattern]) => pattern.test(merchant))?.[1] || 'Other'

  const accountMatch = /(?:xx|XX|a\/c\s*XX)(\d{4})\b/.exec(message)
  const parsed: ParsedSms = {
    amount,
    type,
    merchant,
    category,
    date: smsDate(message) || todayKey(),
  }
  if (accountMatch) parsed.account = `•••• ${accountMatch[1]}`
  return parsed
}
