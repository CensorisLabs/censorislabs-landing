import { useMemo, useState } from 'react'
import { monthKey, monthLabel, shiftMonth } from '../../domain/ledger.ts'
import { balanceSheet, cashFlowStatement, incomeStatement, periodForMonths, trialBalance, type StatementAccount, type StatementLine } from '../../domain/statements.ts'
import './Reports.css'

type LedgerRow = {
  date: string
  amount: number
  type: 'income' | 'expense'
  category: string
  merchant?: string
  account: string
  splits?: Array<{ category: string; amount: number }>
}

type Tab = 'income' | 'balance' | 'cashflow' | 'trial'

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'income', label: 'Income statement' },
  { id: 'balance', label: 'Balance sheet' },
  { id: 'cashflow', label: 'Cash flow' },
  { id: 'trial', label: 'Trial balance' },
]

const money = (value: number) => `₹${(Number.isFinite(value) ? value : 0).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`

function LineRows({ lines, empty }: { lines: StatementLine[]; empty: string }) {
  if (!lines.length) return <p className="report-empty">{empty}</p>
  return <div className="report-rows">{lines.map(line => <div className="report-row" key={line.label}><span>{line.label}</span><b>{money(line.amount)}</b></div>)}</div>
}

export function StatementsPage({ tx, accounts }: { tx: LedgerRow[]; accounts: StatementAccount[] }) {
  const current = monthKey()
  const [fromMonth, setFromMonth] = useState(current)
  const [toMonth, setToMonth] = useState(current)
  const [tab, setTab] = useState<Tab>('income')
  const period = useMemo(() => periodForMonths(fromMonth, toMonth), [fromMonth, toMonth])
  const periodLabel = fromMonth === toMonth ? monthLabel(fromMonth) : `${monthLabel(fromMonth)} – ${monthLabel(toMonth)}`
  const income = useMemo(() => incomeStatement(tx, period), [tx, period])
  const cash = useMemo(() => cashFlowStatement(tx, period), [tx, period])
  const trial = useMemo(() => trialBalance(tx, period), [tx, period])
  const sheet = useMemo(() => balanceSheet(accounts, tx, period), [accounts, tx, period])
  const quarterStart = `${current.slice(0, 4)}-${String(Math.floor((Number(current.slice(5, 7)) - 1) / 3) * 3 + 1).padStart(2, '0')}`
  function setRange(from: string, to: string) { setFromMonth(from); setToMonth(to) }

  const tabLabel = tabs.find(item => item.id === tab)?.label ?? 'Statement'
  return <section className="report-page">
    <div className="report-print-head"><strong>ArthaSetu</strong><span>{tabLabel} · {periodLabel}</span><small>Generated from the local ledger on {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. An estimate from your own entries, not an audited statement.</small></div>
    <div className="section-head"><div><div className="eyebrow">REPORTS · FROM YOUR LEDGER</div><h2>Four statements, one ledger</h2></div><span className="report-period-label">{periodLabel}</span></div>
    <div className="report-period">
      <label>From month<input type="month" value={fromMonth} onChange={event => { setFromMonth(event.target.value); if (event.target.value > toMonth) setToMonth(event.target.value) }} /></label>
      <label>To month<input type="month" value={toMonth} onChange={event => { setToMonth(event.target.value); if (event.target.value < fromMonth) setFromMonth(event.target.value) }} /></label>
      <div className="report-presets">
        <button type="button" className="secondary" onClick={() => setRange(current, current)}>This month</button>
        <button type="button" className="secondary" onClick={() => setRange(shiftMonth(current, -1), shiftMonth(current, -1))}>Last month</button>
        <button type="button" className="secondary" onClick={() => setRange(quarterStart, current)}>This quarter</button>
        <button type="button" className="secondary" onClick={() => setRange(`${current.slice(0, 4)}-01`, current)}>This year</button>
      </div>
    </div>
    <div className="report-tabs" role="tablist">{tabs.map(item => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={tab === item.id ? 'active' : ''} onClick={() => setTab(item.id)}>{item.label}</button>)}</div>

    {tab === 'income' && <div className="report-card">
      <div className="report-head"><h3>Income statement</h3><small>{income.count} ledger rows · {period.from} to {period.to}</small></div>
      <div className="report-split">
        <div><h4>Income</h4><LineRows lines={income.income} empty="No income recorded in this period." /></div>
        <div><h4>Expenses</h4><LineRows lines={income.expenses} empty="No spending recorded in this period." /></div>
      </div>
      <div className="report-totals"><div><small>TOTAL INCOME</small><b>{money(income.totalIncome)}</b></div><div><small>TOTAL EXPENSES</small><b>{money(income.totalExpenses)}</b></div><div><small>{income.net >= 0 ? 'SURPLUS' : 'DEFICIT'}</small><b>{money(income.net)}</b></div></div>
      <p className="report-note">Calculated from your recorded transactions, splits included. Transfers between your own accounts are left out{income.transfersExcluded ? ` (${money(income.transfersExcluded)} in this period)` : ''}. This is a ledger report, not an audited statement.</p>
    </div>}

    {tab === 'balance' && <div className="report-card">
      <div className="report-head"><h3>Balance sheet</h3><small>As at {period.to}</small></div>
      <div className="report-split">
        <div><h4>Assets</h4><LineRows lines={sheet.assets} empty="No asset accounts yet — add one on Financial health." /></div>
        <div><h4>Liabilities</h4><LineRows lines={sheet.liabilities} empty="No credit accounts recorded." /></div>
      </div>
      <div className="report-totals"><div><small>TOTAL ASSETS</small><b>{money(sheet.totalAssets)}</b></div><div><small>TOTAL LIABILITIES</small><b>{money(sheet.totalLiabilities)}</b></div><div><small>NET WORTH</small><b>{money(sheet.equity)}</b></div></div>
      <p className="report-note">Balances are the ones you entered on Financial health, rolled back by any movement recorded after {period.to}. Because ArthaSetu keeps a single-entry ledger, net worth is the difference between those balances rather than a double-entry equity account. Surplus in this period: {money(sheet.periodNet)} · cumulative recorded surplus: {money(sheet.ledgerNetToDate)}.</p>
    </div>}

    {tab === 'cashflow' && <div className="report-card">
      <div className="report-head"><h3>Cash flow</h3><small>{periodLabel}</small></div>
      <div className="report-split">
        <div><h4>Money in</h4><LineRows lines={cash.inflows} empty="Nothing came in during this period." /></div>
        <div><h4>Money out</h4><LineRows lines={cash.outflows} empty="Nothing went out during this period." /></div>
      </div>
      <div className="report-totals"><div><small>TOTAL IN</small><b>{money(cash.totalIn)}</b></div><div><small>TOTAL OUT</small><b>{money(cash.totalOut)}</b></div><div><small>NET MOVEMENT</small><b>{money(cash.net)}</b></div></div>
      {cash.months.length > 0 && <div className="report-table"><div className="report-table-head report-table-head--cash"><span>Month</span><span>In</span><span>Out</span><span>Net</span></div>{cash.months.map(month => <div className="report-table-row report-table-row--cash" key={month.month}><span>{monthLabel(month.month)}</span><b>{money(month.inflow)}</b><b>{money(month.outflow)}</b><b>{money(month.net)}</b></div>)}</div>}
      <p className="report-note">Every recorded row is counted once: income as money in, spending as money out. Transfers between your own accounts appear as their own line because they do move cash, but they are not income or spending.</p>
    </div>}

    {tab === 'trial' && <div className="report-card">
      <div className="report-head"><h3>Trial balance</h3><small>{periodLabel}</small></div>
      {trial.rows.length === 0 ? <p className="report-empty">No rows in this period, so there is nothing to balance.</p> : <div className="report-table"><div className="report-table-head"><span>Ledger</span><span>Debit</span><span>Credit</span></div>{trial.rows.map(row => <div className="report-table-row" key={`${row.kind}:${row.label}`}><span><i className={row.kind === 'account' ? 'tag tag--account' : 'tag'}>{row.kind === 'account' ? 'Account' : 'Category'}</i>{row.label}</span><b>{row.debit ? money(row.debit) : '—'}</b><b>{row.credit ? money(row.credit) : '—'}</b></div>)}</div>}
      <div className="report-totals"><div><small>TOTAL DEBIT</small><b>{money(trial.totalDebit)}</b></div><div><small>TOTAL CREDIT</small><b>{money(trial.totalCredit)}</b></div><div><small>CHECK</small><b>{trial.balanced ? 'Balanced' : 'Out of balance'}</b></div></div>
      <p className="report-note">Each row posts once to its account and once to its category, so the two totals tie by construction. It is a derived check on the ledger, not a separate set of books.</p>
    </div>}
  </section>
}
