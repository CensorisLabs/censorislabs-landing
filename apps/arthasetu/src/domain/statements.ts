import { isTransfer, isTransferCategory, splitParts, type TxType } from './ledger.ts'
import { fromMinorUnits, toMinorUnits } from './transactions.ts'

export type StatementTx = {
  date: string
  amount: number
  type: TxType
  category: string
  merchant?: string
  account?: string
  splits?: Array<{ category: string; amount: number }>
}

export type StatementAccount = { name: string; kind: string; balance: number }

export type Period = { from: string; to: string }

export type StatementLine = { label: string; amount: number }

export type IncomeStatement = {
  income: StatementLine[]
  expenses: StatementLine[]
  totalIncome: number
  totalExpenses: number
  net: number
  transfersExcluded: number
  count: number
}

export type CashFlowStatement = {
  inflows: StatementLine[]
  outflows: StatementLine[]
  totalIn: number
  totalOut: number
  net: number
  months: Array<{ month: string; inflow: number; outflow: number; net: number }>
}

export type TrialBalanceRow = { kind: 'account' | 'category'; label: string; debit: number; credit: number }

export type TrialBalance = {
  rows: TrialBalanceRow[]
  totalDebit: number
  totalCredit: number
  balanced: boolean
}

export type BalanceSheet = {
  assets: StatementLine[]
  liabilities: StatementLine[]
  totalAssets: number
  totalLiabilities: number
  equity: number
  periodNet: number
  ledgerNetToDate: number
}

/** Money is summed in paise so repeated addition cannot drift by a fraction. */
const paise = (value: number | string): number => toMinorUnits(value) ?? 0

const monthEndDay = (month: string): string => {
  const match = String(month).match(/^(\d{4})-(\d{2})$/)
  if (!match) return ''
  const year = Number(match[1])
  const monthIndex = Number(match[2])
  if (monthIndex < 1 || monthIndex > 12) return ''
  const date = new Date(Date.UTC(year, monthIndex, 0))
  return date.getUTCMonth() === monthIndex - 1 ? `${year}-${String(monthIndex).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}` : ''
}

/** An inclusive date range covering whole months, so a report never splits a month. */
export function periodForMonths(fromMonth: string, toMonth = fromMonth): Period {
  const start = /^\d{4}-\d{2}$/.test(fromMonth) && monthEndDay(fromMonth) ? fromMonth : toMonth
  const end = /^\d{4}-\d{2}$/.test(toMonth) && monthEndDay(toMonth) ? toMonth : start
  const [first, last] = start <= end ? [start, end] : [end, start]
  return { from: `${first}-01`, to: monthEndDay(last) || `${last}-30` }
}

export function inPeriod(date: string, period: Period): boolean {
  const day = String(date).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= period.from && day <= period.to
}

export function periodRows(transactions: StatementTx[], period: Period): StatementTx[] {
  return transactions.filter(item => inPeriod(item.date, period)).sort((a, b) => a.date.localeCompare(b.date))
}

function add(total: Map<string, number>, label: string, amount: number) {
  total.set(label, (total.get(label) || 0) + amount)
}

function lines(total: Map<string, number>, sign = 1): StatementLine[] {
  return [...total.entries()]
    .filter(([, amount]) => amount !== 0)
    .map(([label, amount]) => ({ label, amount: fromMinorUnits(amount * sign) }))
    .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
}

/** Income and spending for the period, honouring splits and leaving transfers out. */
export function incomeStatement(transactions: StatementTx[], period: Period): IncomeStatement {
  const income = new Map<string, number>()
  const expenses = new Map<string, number>()
  let transfers = 0
  const rows = periodRows(transactions, period)
  for (const row of rows) {
    if (row.type === 'income') {
      if (isTransfer(row)) { transfers += paise(row.amount); continue }
      add(income, row.category || 'Income', paise(row.amount))
      continue
    }
    if (!row.splits?.length && isTransfer(row)) { transfers += paise(row.amount); continue }
    for (const part of splitParts(row as StatementTx & { category: string; amount: number; type: TxType })) {
      if (isTransferCategory(part.category)) { transfers += paise(part.amount); continue }
      add(expenses, part.category, paise(part.amount))
    }
  }
  const totalIncome = [...income.values()].reduce((sum, value) => sum + value, 0)
  const totalExpenses = [...expenses.values()].reduce((sum, value) => sum + value, 0)
  return {
    income: lines(income),
    expenses: lines(expenses),
    totalIncome: fromMinorUnits(totalIncome),
    totalExpenses: fromMinorUnits(totalExpenses),
    net: fromMinorUnits(totalIncome - totalExpenses),
    transfersExcluded: fromMinorUnits(transfers),
    count: rows.length,
  }
}

/** Direct cash movement: what left and entered the recorded accounts each month. */
export function cashFlowStatement(transactions: StatementTx[], period: Period): CashFlowStatement {
  const inflows = new Map<string, number>()
  const outflows = new Map<string, number>()
  const months = new Map<string, { inflow: number; outflow: number }>()
  let totalIn = 0
  let totalOut = 0
  for (const row of periodRows(transactions, period)) {
    const month = String(row.date).slice(0, 7)
    const bucket = months.get(month) || { inflow: 0, outflow: 0 }
    const amount = paise(row.amount)
    if (row.type === 'income') {
      add(inflows, row.category || 'Income', amount)
      totalIn += amount
      bucket.inflow += amount
    } else {
      const parts = row.splits?.length ? splitParts(row as StatementTx & { category: string; amount: number; type: TxType }) : [{ category: row.category, amount: row.amount }]
      for (const part of parts) {
        const partPaise = paise(part.amount)
        add(outflows, isTransferCategory(part.category) ? 'Transfers between your accounts' : part.category, partPaise)
        totalOut += partPaise
        bucket.outflow += partPaise
      }
    }
    months.set(month, bucket)
  }
  return {
    inflows: lines(inflows),
    outflows: lines(outflows),
    totalIn: fromMinorUnits(totalIn),
    totalOut: fromMinorUnits(totalOut),
    net: fromMinorUnits(totalIn - totalOut),
    months: [...months.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, value]) => ({ month, inflow: fromMinorUnits(value.inflow), outflow: fromMinorUnits(value.outflow), net: fromMinorUnits(value.inflow - value.outflow) })),
  }
}

/** Every row is posted once as a debit and once as a credit: spending debits its
 * category and credits the account, income debits the account and credits its
 * category. The totals therefore tie by construction, which is what makes the
 * statement useful as a check rather than a second set of books. */
export function trialBalance(transactions: StatementTx[], period: Period): TrialBalance {
  const rows = new Map<string, TrialBalanceRow>()
  const row = (kind: 'account' | 'category', label: string, debit = 0, credit = 0) => {
    const key = `${kind}:${label}`
    const current = rows.get(key) || { kind, label, debit: 0, credit: 0 }
    current.debit += debit
    current.credit += credit
    rows.set(key, current)
  }
  for (const entry of periodRows(transactions, period)) {
    const amount = paise(entry.amount)
    const account = entry.account?.trim() || 'Unassigned account'
    if (entry.type === 'income') {
      row('account', account, amount)
      row('category', entry.category || 'Income', 0, amount)
      continue
    }
    row('account', account, 0, amount)
    const parts = entry.splits?.length ? splitParts(entry as StatementTx & { category: string; amount: number; type: TxType }) : [{ category: entry.category, amount: entry.amount }]
    for (const part of parts) {
      const label = isTransferCategory(part.category) ? 'Transfers between your accounts' : part.category
      row('category', label, paise(part.amount))
    }
  }
  const list = [...rows.values()].sort((a, b) => a.kind === b.kind ? a.label.localeCompare(b.label) : a.kind === 'account' ? -1 : 1)
  const totalDebit = list.reduce((sum, item) => sum + item.debit, 0)
  const totalCredit = list.reduce((sum, item) => sum + item.credit, 0)
  return {
    rows: list.map(item => ({ ...item, debit: fromMinorUnits(item.debit), credit: fromMinorUnits(item.credit) })),
    totalDebit: fromMinorUnits(totalDebit),
    totalCredit: fromMinorUnits(totalCredit),
    balanced: totalDebit === totalCredit,
  }
}

/** Account balances are the ones entered in Financial health, so a report that
 * ends before today rolls them back by the recorded movement that came after
 * it. Transfers move money between accounts, so they are included here. */
export function accountBalancesAt(accounts: StatementAccount[], transactions: StatementTx[], asOf: string): Array<StatementAccount & { openingBalance: number; movement: number }> {
  return accounts.map(account => {
    let movement = 0
    for (const entry of transactions) {
      if (String(entry.date).slice(0, 10) <= asOf) continue
      if ((entry.account || '').trim().toLowerCase() !== account.name.trim().toLowerCase()) continue
      movement += entry.type === 'income' ? paise(entry.amount) : -paise(entry.amount)
    }
    return { ...account, balance: fromMinorUnits(paise(account.balance) - movement), movement: fromMinorUnits(-movement), openingBalance: account.balance }
  })
}

export function balanceSheet(accounts: StatementAccount[], transactions: StatementTx[], period: Period): BalanceSheet {
  const at = accountBalancesAt(accounts, transactions, period.to)
  const isLiability = (account: StatementAccount) => account.kind.toLowerCase().includes('credit')
  const assets = at.filter(account => !isLiability(account)).map(account => ({ label: account.name, amount: account.balance }))
  const liabilities = at.filter(isLiability).map(account => ({ label: account.name, amount: Math.abs(account.balance) }))
  const totalAssets = fromMinorUnits(assets.reduce((sum, item) => sum + paise(item.amount), 0))
  const totalLiabilities = fromMinorUnits(liabilities.reduce((sum, item) => sum + paise(item.amount), 0))
  const periodNet = incomeStatement(transactions, period).net
  const ledgerNetToDate = fromMinorUnits(transactions.reduce((sum, entry) => {
    if (String(entry.date).slice(0, 10) > period.to || isTransfer(entry)) return sum
    return sum + (entry.type === 'income' ? paise(entry.amount) : -nonTransferPaise(entry))
  }, 0))
  return {
    assets,
    liabilities,
    totalAssets,
    totalLiabilities,
    equity: fromMinorUnits(paise(totalAssets) - paise(totalLiabilities)),
    periodNet,
    ledgerNetToDate,
  }
}

function nonTransferPaise(entry: StatementTx): number {
  if (!entry.splits?.length) return paise(entry.amount)
  return splitParts(entry as StatementTx & { category: string; amount: number; type: TxType })
    .filter(part => !isTransferCategory(part.category))
    .reduce((sum, part) => sum + paise(part.amount), 0)
}
