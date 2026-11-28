import { useMemo, useState } from 'react'
import {
  checkStatementBalance,
  parseCsvText,
  previewStatementRows,
  unmatchedExceptions,
  type ColumnMapping,
  type ImportPreviewRow,
  type SignedAmountConvention,
  type StatementDateFormat,
  type StatementTransaction,
  type TransactionDraft,
} from '../../domain/reconciliation.ts'
import './StatementImport.css'

type Props = {
  existing: readonly StatementTransaction[]
  onClose: () => void
  onCommit: (items: readonly TransactionDraft[]) => Promise<void>
}
type Field = 'date' | 'payee' | 'amount' | 'debit' | 'credit' | 'account' | 'category'
type Columns = Record<Field, string>
const emptyColumns: Columns = { date: '', payee: '', amount: '', debit: '', credit: '', account: '', category: '' }
const fields: Array<{ id: Field; label: string }> = [
  { id: 'date', label: 'Date · required' }, { id: 'payee', label: 'Payee / description · required' },
  { id: 'amount', label: 'Signed amount' }, { id: 'debit', label: 'Debit / withdrawal' },
  { id: 'credit', label: 'Credit / deposit' }, { id: 'account', label: 'Account · optional' },
  { id: 'category', label: 'Category · optional' },
]
const findHeader = (headers: string[], names: string[]) => {
  const index = headers.findIndex(header => names.some(name => header.toLowerCase().replace(/[^a-z]/g, '').includes(name)))
  return index < 0 ? '' : String(index)
}
const formatMoney = (value: number) => `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function StatementImportModal({ existing, onClose, onCommit }: Props) {
  const [csvRows, setCsvRows] = useState<string[][]>([])
  const [fileName, setFileName] = useState('')
  const [hasHeader, setHasHeader] = useState(true)
  const [columns, setColumns] = useState<Columns>(emptyColumns)
  const [dateFormat, setDateFormat] = useState<StatementDateFormat | ''>('')
  const [amountConvention, setAmountConvention] = useState<SignedAmountConvention>('negative-expense')
  const [preview, setPreview] = useState<ImportPreviewRow[]>([])
  const [included, setIncluded] = useState<Set<number>>(new Set())
  const [opening, setOpening] = useState('')
  const [closing, setClosing] = useState('')
  const [balanceCheckEnabled, setBalanceCheckEnabled] = useState(false)
  const [allowMismatch, setAllowMismatch] = useState(false)
  const [page, setPage] = useState(0)
  const [error, setError] = useState('')
  const [committing, setCommitting] = useState(false)

  const headerCells = csvRows[0] ?? []
  const labels = headerCells.map((cell, index) => hasHeader ? (cell.trim() || `Column ${index + 1}`) : `Column ${index + 1}`)
  const dataRows = csvRows.slice(hasHeader ? 1 : 0)
  const selectedColumns = Object.fromEntries(fields.map(field => [field.id, columns[field.id] === '' ? null : Number(columns[field.id])])) as Record<Field, number | null>
  const usingSignedAmount = selectedColumns.amount !== null && selectedColumns.debit === null && selectedColumns.credit === null
  const mappingIsValid = Boolean(dateFormat && selectedColumns.date !== null && selectedColumns.payee !== null && (
    usingSignedAmount || (selectedColumns.amount === null && (selectedColumns.debit !== null || selectedColumns.credit !== null))
  ))
  const selectedRows = preview.filter((row, index) => included.has(index) && row.status === 'ready' && row.draft)
  const exceptions = unmatchedExceptions(preview)
  const balance = useMemo(() => balanceCheckEnabled && opening.trim() && closing.trim()
    ? checkStatementBalance(opening, closing, selectedRows)
    : null, [balanceCheckEnabled, opening, closing, selectedRows])
  const pageSize = 40
  const pageCount = Math.max(1, Math.ceil(preview.length / pageSize))
  const pageRows = preview.slice(page * pageSize, (page + 1) * pageSize)
  const mismatchNeedsOverride = Boolean(balance?.valid && !balance.balanced && !allowMismatch)

  function resetPreview() { setPreview([]); setIncluded(new Set()); setPage(0); setBalanceCheckEnabled(false); setOpening(''); setClosing(''); setAllowMismatch(false); setError('') }
  function setColumn(field: Field, value: string) { setColumns(current => ({ ...current, [field]: value })); resetPreview() }
  async function readFile(file?: File) {
    resetPreview(); setCsvRows([]); setFileName(''); setDateFormat(''); setColumns(emptyColumns)
    if (!file) return
    if (file.size > 10_000_000) { setError('Choose a CSV under the 10 MB local-import limit.'); return }
    try {
      const parsed = parseCsvText(await file.text())
      const names = parsed[0] ?? []
      const date = findHeader(names, ['transactiondate', 'date', 'valuedate'])
      const payee = findHeader(names, ['description', 'payee', 'merchant', 'narration', 'details'])
      const debit = findHeader(names, ['debit', 'withdrawal', 'paidout'])
      const credit = findHeader(names, ['credit', 'deposit', 'paidin'])
      const separate = debit !== '' || credit !== ''
      setCsvRows(parsed); setFileName(file.name)
      setColumns({ date, payee, amount: separate ? '' : findHeader(names, ['amount']), debit, credit, account: findHeader(names, ['account']), category: findHeader(names, ['category']) })
      setError('')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not read this CSV locally.') }
  }
  function runPreview() {
    if (!mappingIsValid || !dateFormat) { setError('Map a date and payee, choose an explicit date format, and choose either one signed amount or debit/credit columns.'); return }
    setBalanceCheckEnabled(false); setOpening(''); setClosing(''); setAllowMismatch(false)
    try {
      const mapping: ColumnMapping = {
        date: selectedColumns.date!, payee: selectedColumns.payee!,
        amount: usingSignedAmount ? selectedColumns.amount : null,
        debit: usingSignedAmount ? null : selectedColumns.debit,
        credit: usingSignedAmount ? null : selectedColumns.credit,
        account: selectedColumns.account, category: selectedColumns.category,
      }
      const next = previewStatementRows(dataRows, mapping, dateFormat, existing, amountConvention, hasHeader ? 2 : 1)
      setPreview(next)
      setIncluded(new Set(next.flatMap((row, index) => row.status === 'ready' && row.matches.length === 0 ? [index] : [])))
      setPage(0); setAllowMismatch(false); setError('')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not prepare the local preview.') }
  }
  function toggleRow(index: number) {
    const row = preview[index]
    if (!row || row.status !== 'ready' || !row.draft) return
    setIncluded(current => { const next = new Set(current); if (next.has(index)) next.delete(index); else next.add(index); return next })
    setAllowMismatch(false)
  }
  function includeAllClearRows() {
    setIncluded(new Set(preview.flatMap((row, index) => row.status === 'ready' && row.matches.length === 0 ? [index] : [])))
    setAllowMismatch(false)
  }
  async function submit() {
    if (!selectedRows.length || mismatchNeedsOverride || balance?.valid === false || committing) return
    if (balanceCheckEnabled && (!opening.trim() || !closing.trim())) { setError('Enter both statement balances or remove the optional balance check.'); return }
    setCommitting(true); setError('')
    try { await onCommit(selectedRows.map(row => row.draft!)) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save this import to the local vault.') }
    finally { setCommitting(false) }
  }

  return <div className="modal-backdrop"><section className="modal modal--wide statement-import" role="dialog" aria-modal="true" aria-labelledby="statement-import-title">
    <button type="button" className="modal-close" onClick={onClose} aria-label="Close CSV import">×</button>
    <div className="eyebrow">PRIVATE · LOCAL CSV REVIEW</div><h2 id="statement-import-title">Import a statement</h2>
    <p className="subtitle">The file is read in this browser only. Nothing is uploaded. Rows are previewed, duplicates are blocked, and the last committed batch can be undone.</p>
    <label>CSV file<input type="file" accept=".csv,text/csv" onChange={event => { void readFile(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} /></label>
    {fileName && <p className="import-file-name">Selected file: <b>{fileName}</b> · {dataRows.length} data rows</p>}
    {csvRows.length > 0 && <>
      <div className="import-options"><label><input type="checkbox" checked={hasHeader} onChange={event => { setHasHeader(event.target.checked); resetPreview() }} /> First row contains column names</label>
        <label>Statement date format<select value={dateFormat} onChange={event => { setDateFormat(event.target.value as StatementDateFormat | ''); resetPreview() }}><option value="">Choose format…</option><option value="ISO">YYYY-MM-DD</option><option value="DMY">DD/MM/YYYY</option><option value="MDY">MM/DD/YYYY</option><option value="YMD">YYYY/MM/DD</option></select></label></div>
      <div className="import-map-grid">{fields.map(field => <label key={field.id}>{field.label}<select value={columns[field.id]} onChange={event => setColumn(field.id, event.target.value)}><option value="">Do not map</option>{labels.map((label, index) => <option key={`${index}:${label}`} value={index}>{label} · column {index + 1}</option>)}</select></label>)}</div>
      {usingSignedAmount && <label>Signed amount convention<select value={amountConvention} onChange={event => { setAmountConvention(event.target.value as SignedAmountConvention); resetPreview() }}><option value="negative-expense">Negative = expense; positive = income</option><option value="positive-expense">Positive = expense; negative = income</option></select></label>}
      <button className="secondary" type="button" disabled={!mappingIsValid || !dateFormat} onClick={runPreview}>Prepare preview</button>
    </>}
    {preview.length > 0 && <div className="import-review">
      <div className="import-summary"><b>{selectedRows.length} rows selected</b><span>{exceptions.length} rows need review</span><button type="button" className="text-button" onClick={includeAllClearRows}>Select unique rows with no suggested match</button></div>
      {balanceCheckEnabled ? <><div className="form-row"><label>Statement opening balance (₹)<input value={opening} inputMode="decimal" onChange={event => { setOpening(event.target.value); setAllowMismatch(false) }} placeholder="Required for check" /></label><label>Statement closing balance (₹)<input value={closing} inputMode="decimal" onChange={event => { setClosing(event.target.value); setAllowMismatch(false) }} placeholder="Required for check" /></label></div><button type="button" className="text-button" onClick={() => { setBalanceCheckEnabled(false); setOpening(''); setClosing(''); setAllowMismatch(false) }}>Remove balance check</button></> : <button type="button" className="text-button" onClick={() => setBalanceCheckEnabled(true)}>Add opening/closing balance check</button>}
      {balanceCheckEnabled && (!opening.trim() || !closing.trim()) && <p className="security-help">Enter both balances to run the reconciliation; the check is optional.</p>}
      {balance && <div className={`import-balance ${balance.balanced ? 'is-good' : 'is-warning'}`} role="status">{balance.message}{balance.valid && <span> Difference: {formatMoney(balance.differenceMinor / 100)}</span>}</div>}
      {balance?.valid && !balance.balanced && <label className="import-override"><input type="checkbox" checked={allowMismatch} onChange={event => setAllowMismatch(event.target.checked)} /> I reviewed the mismatch and still want to import the selected rows.</label>}
      <div className="import-table-wrap"><table className="import-table"><thead><tr><th>Include</th><th>Row</th><th>Date</th><th>Payee</th><th>Direction</th><th>Amount</th><th>Review</th></tr></thead><tbody>{pageRows.map((row, offset) => { const index = page * pageSize + offset; return <tr key={`${row.rowNumber}:${index}`} className={row.status !== 'ready' || row.matches.length ? 'needs-review' : ''}><td><input type="checkbox" aria-label={`Include CSV row ${row.rowNumber}`} disabled={row.status !== 'ready'} checked={included.has(index)} onChange={() => toggleRow(index)} /></td><td>{row.rowNumber}</td><td>{row.draft?.date ?? '—'}</td><td>{row.draft?.merchant ?? '—'}</td><td>{row.draft?.type ?? '—'}</td><td>{row.draft ? formatMoney(row.draft.amount) : '—'}</td><td>{row.message}{row.matches.length > 0 && <small> Possible match: {row.matches.map(match => `${match.date} · ${match.merchant} · ${formatMoney(match.amount)}`).join('; ')}</small>}</td></tr> })}</tbody></table></div>
      <div className="import-pagination"><button type="button" className="secondary" disabled={page === 0} onClick={() => setPage(value => Math.max(0, value - 1))}>Previous</button><span>Page {page + 1} of {pageCount} · showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, preview.length)} of {preview.length}</span><button type="button" className="secondary" disabled={page + 1 >= pageCount} onClick={() => setPage(value => Math.min(pageCount - 1, value + 1))}>Next</button></div>
      <div className="modal-actions"><button type="button" className="secondary" onClick={onClose} disabled={committing}>Cancel</button><button type="button" className="add-button" disabled={!selectedRows.length || mismatchNeedsOverride || balance?.valid === false || committing || (balanceCheckEnabled && (!opening.trim() || !closing.trim()))} onClick={submit}>{committing ? 'Saving locally…' : `Import ${selectedRows.length} reviewed rows`}</button></div>
    </div>}
    {error && <p className="error" role="status">{error}</p>}
  </section></div>
}
