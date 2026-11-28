import { useMemo, useState } from 'react'
import { localDateInput } from '../../domain/transactions.ts'
import { allocation, portfolioTotals, position, type Holding } from '../../domain/portfolio.ts'
import './Investments.css'

const money = (value: number) => `₹${(Number.isFinite(value) ? value : 0).toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`
const percent = (value: number | null) => value === null ? '—' : `${value >= 0 ? '+' : ''}${(value * 100).toFixed(1)}%`
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function InvestmentsPage({ holdings, onChange, notify }: { holdings: Holding[]; onChange: (holdings: Holding[]) => void; notify: (message: string) => void }) {
  const [name, setName] = useState('')
  const [units, setUnits] = useState('')
  const [buyPrice, setBuyPrice] = useState('')
  const [buyDate, setBuyDate] = useState(localDateInput())
  const [selling, setSelling] = useState<string | null>(null)
  const [saleUnits, setSaleUnits] = useState('')
  const [salePrice, setSalePrice] = useState('')
  const [saleDate, setSaleDate] = useState(localDateInput())
  const [error, setError] = useState('')

  const totals = useMemo(() => portfolioTotals(holdings), [holdings])
  const spread = useMemo(() => allocation(holdings), [holdings])

  function addLot(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const label = name.trim()
    const count = Number(units)
    const price = Number(buyPrice)
    if (!label) { setError('Name the holding you are buying.'); return }
    if (!Number.isFinite(count) || count <= 0) { setError('Units must be a number greater than zero.'); return }
    if (!Number.isFinite(price) || price < 0) { setError('Buy price must be zero or more.'); return }
    if (!buyDate) { setError('Choose the purchase date.'); return }
    const existing = holdings.find(holding => holding.name.trim().toLowerCase() === label.toLowerCase())
    const lot = { id: newId(), date: buyDate, units: count, price }
    if (existing) {
      onChange(holdings.map(holding => holding.id === existing.id
        ? { ...holding, price: holding.price > 0 ? holding.price : price, lots: [...holding.lots, lot] }
        : holding))
    } else {
      onChange([...holdings, { id: newId(), name: label, price, lots: [lot], sales: [] }])
    }
    setName(''); setUnits(''); setBuyPrice(''); setBuyDate(localDateInput()); setError('')
    notify(`Added ${count} ${count === 1 ? 'unit' : 'units'} of ${label}`)
  }

  function recordSale(holding: Holding) {
    const count = Number(saleUnits)
    const price = Number(salePrice)
    if (!Number.isFinite(count) || count <= 0) { setError('Enter how many units you sold.'); return }
    if (!Number.isFinite(price) || price < 0) { setError('Enter the sale price per unit.'); return }
    if (!saleDate) { setError('Choose the sale date.'); return }
    const available = position(holding).units
    if (count > available + 1e-9) { setError(`You hold ${available} units of ${holding.name}.`); return }
    onChange(holdings.map(item => item.id === holding.id ? { ...item, sales: [...item.sales, { id: newId(), date: saleDate, units: count, price }] } : item))
    setSelling(null); setSaleUnits(''); setSalePrice(''); setSaleDate(localDateInput()); setError('')
    notify(`Recorded a sale of ${count} ${count === 1 ? 'unit' : 'units'} of ${holding.name}`)
  }

  function setPrice(holding: Holding, value: string) {
    const price = Math.max(0, Number(value) || 0)
    onChange(holdings.map(item => item.id === holding.id ? { ...item, price } : item))
  }

  const concentrated = spread.topPercent !== null && spread.topPercent >= 40

  return <div className="pf-page">
    <section className="pf-hero">
      <div>
        <div className="eyebrow">INVESTMENTS · LOCAL PORTFOLIO</div>
        <h2>Lots, cost and what each one is worth.</h2>
        <p>Buy lots and sales stay in your local vault. Prices are the ones you type, so every value here is a snapshot of your last entry, not a market feed.</p>
      </div>
      <div className="pf-hero-total"><small>MARKET VALUE</small><strong>{money(totals.value)}</strong><span>{totals.count} {totals.count === 1 ? 'holding' : 'holdings'}</span></div>
    </section>

    <div className="pf-cards">
      <div className="pf-card"><small>INVESTED · FIFO COST</small><b>{money(totals.invested)}</b></div>
      <div className="pf-card"><small>UNREALISED</small><b className={totals.unrealised < 0 ? 'is-down' : 'is-up'}>{money(totals.unrealised)}<i>{percent(totals.unrealisedPercent)}</i></b></div>
      <div className="pf-card"><small>REALISED · FIFO</small><b className={totals.realised < 0 ? 'is-down' : 'is-up'}>{money(totals.realised)}</b></div>
    </div>

    {holdings.length === 0 ? <section className="pf-empty">
      <h3>No holdings yet.</h3>
      <p>Add the first buy lot below — a name, how many units, the price you paid and the date. You can record sales later and the realised gain is worked out from the lots.</p>
    </section> : <>
      <section className="pf-holdings">
        {holdings.map(holding => {
          const at = position(holding)
          return <article className="pf-holding" key={holding.id}>
            <header>
              <div><h3>{holding.name}</h3><small>{at.units.toLocaleString('en-IN')} units · bought in {holding.lots.length} {holding.lots.length === 1 ? 'lot' : 'lots'}{holding.sales.length ? ` · ${holding.sales.length} sale${holding.sales.length === 1 ? '' : 's'}` : ''}</small></div>
              <button type="button" className="text-button" onClick={() => { onChange(holdings.filter(item => item.id !== holding.id)); notify(`${holding.name} removed`) }}>Remove</button>
            </header>
            <div className="pf-holding-grid">
              <label>Price per unit<input type="number" min="0" step="0.01" value={holding.price} onChange={event => setPrice(holding, event.target.value)} inputMode="decimal" /></label>
              <div className="pf-metric"><small>MARKET VALUE</small><b>{money(at.marketValue)}</b></div>
              <div className="pf-metric"><small>FIFO AVG COST</small><b>{money(at.fifo.averageCost)}</b></div>
              <div className="pf-metric"><small>WEIGHTED AVG COST</small><b>{money(at.average.averageCost)}</b></div>
              <div className="pf-metric"><small>UNREALISED</small><b className={at.unrealised < 0 ? 'is-down' : 'is-up'}>{money(at.unrealised)}<i>{percent(at.unrealisedPercent)}</i></b></div>
              <div className="pf-metric"><small>REALISED</small><b className={at.realised < 0 ? 'is-down' : 'is-up'}>{money(at.realised)}</b></div>
            </div>
            {selling === holding.id ? <div className="pf-sale">
              <label>Units sold<input type="number" min="0" step="0.0001" value={saleUnits} onChange={event => setSaleUnits(event.target.value)} inputMode="decimal" /></label>
              <label>Sale price<input type="number" min="0" step="0.01" value={salePrice} onChange={event => setSalePrice(event.target.value)} inputMode="decimal" /></label>
              <label>Date<input type="date" value={saleDate} max={localDateInput()} onChange={event => setSaleDate(event.target.value)} /></label>
              <div className="pf-sale-actions"><button type="button" className="add-button" onClick={() => recordSale(holding)}>Record sale</button><button type="button" className="secondary" onClick={() => { setSelling(null); setError('') }}>Cancel</button></div>
            </div> : <button type="button" className="secondary pf-sale-open" disabled={at.units <= 0} onClick={() => { setSelling(holding.id); setSaleUnits(''); setSalePrice(String(at.price || '')); setError('') }}>Record a sale</button>}
          </article>
        })}
      </section>

      <section className="pf-alloc">
        <div className="section-head compact"><div><h3>Allocation</h3><p className="pf-note">Share of the market value you entered. Assets kept outside these holdings are not counted.</p></div></div>
        <div className="pf-alloc-rows">{spread.rows.map(row => <div className="pf-alloc-row" key={row.id}><span>{row.name}</span><div className="pf-bar"><i style={{ width: `${Math.max(1, row.percent)}%` }} /></div><b>{row.percent.toFixed(1)}%</b><small>{money(row.value)}</small></div>)}</div>
        {concentrated && <p className="pf-warning">{spread.topName} is {spread.topPercent?.toFixed(0)}% of the entered portfolio. A single holding that large moves the whole result with its own price.</p>}
      </section>
    </>}

    <section className="pf-add">
      <div className="eyebrow">ADD A BUY LOT</div>
      <form onSubmit={addLot}>
        <label>Holding name<input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Nifty 50 index fund" /></label>
        <label>Units<input type="number" min="0" step="0.0001" value={units} onChange={event => setUnits(event.target.value)} inputMode="decimal" placeholder="0" /></label>
        <label>Price per unit<input type="number" min="0" step="0.01" value={buyPrice} onChange={event => setBuyPrice(event.target.value)} inputMode="decimal" placeholder="0" /></label>
        <label>Purchase date<input type="date" value={buyDate} max={localDateInput()} onChange={event => setBuyDate(event.target.value)} /></label>
        <button className="add-button" type="submit">Add lot</button>
      </form>
      {error && <p className="pf-error" role="status">{error}</p>}
      <p className="pf-note">Two cost bases are shown because neither is universally right: FIFO sells the oldest lot first, while weighted average realises each sale at the running average. Losses and gains here are your own arithmetic on your own entries — not tax advice or a filing.</p>
    </section>
  </div>
}
