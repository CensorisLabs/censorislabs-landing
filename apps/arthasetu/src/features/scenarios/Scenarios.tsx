import { useMemo, useState } from 'react'
import type { PlanningState } from '../../domain/planning.ts'
import { compareScenarios, createScenario, scenarioSummary } from '../../domain/scenarios.ts'
import './Scenarios.css'

const money = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : `₹${Math.round(value).toLocaleString('en-IN')}`
const months = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : value === 0 ? 'already free' : `${Math.round(value)} mo`
const years = (value: number | null) => value === null || !Number.isFinite(value) ? '—' : value < 0.05 ? 'reached' : `${value.toFixed(1)} yr`
// A plan with no expenses has no FIRE target, so it has no answer rather than a
// bad one. Say which it is instead of calling both "not on this saving rate".
const fireText = (summary: { fireYears: number | null; fireTarget: number } | undefined) => {
  if (!summary) return '—'
  if (summary.fireTarget <= 0) return 'set expenses'
  if (summary.fireYears === null) return 'not on this saving rate'
  return years(summary.fireYears)
}
const format = (kind: 'money' | 'months' | 'years', value: number | null) => kind === 'money' ? money(value) : kind === 'months' ? months(value) : years(value)
const newId = () => `sc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
// Lower is better for anything you pay; higher is better for what you keep.
const GOOD_WHEN_DOWN = new Set(['taxNew', 'taxOld', 'emi', 'emiInterest', 'debtMonths', 'debtInterest', 'fireYears'])

export function ScenariosPage({ planning, onChange, notify }: { planning: PlanningState; onChange: (next: PlanningState) => void; notify: (message: string) => void }) {
  const [name, setName] = useState('')
  const [left, setLeft] = useState<string>('current')
  const [right, setRight] = useState<string>(planning.scenarios[0]?.id || 'current')
  const scenarios = planning.scenarios
  const options = [{ id: 'current', name: 'Current plan', savedAt: Date.now(), planning } as const, ...scenarios]

  const summaries = useMemo(() => new Map(options.map(option => [option.id, scenarioSummary(option.planning)])), [planning, scenarios])
  const a = summaries.get(left) || summaries.get('current')
  const b = summaries.get(right === left ? 'current' : right) || summaries.get('current')
  const rows = a && b ? compareScenarios(a, b) : []

  function save() {
    const label = name.trim() || `Plan ${scenarios.length + 1}`
    const scenario = createScenario(planning, label, newId())
    onChange({ ...planning, scenarios: [scenario, ...scenarios].slice(0, 20) })
    setName('')
    // Compare the plan just saved against the previous one, which is what a
    // second save is usually for. With one scenario it sits against the live plan.
    setLeft(scenarios[0]?.id || 'current')
    setRight(scenario.id)
    notify(`Saved “${scenario.name}” — it keeps its inputs, not its results`)
  }

  function apply(id: string) {
    const scenario = scenarios.find(item => item.id === id)
    if (!scenario) return
    onChange({ ...scenario.planning, scenarios })
    notify(`Loaded “${scenario.name}” into the planner`)
  }

  function remove(id: string) {
    const scenario = scenarios.find(item => item.id === id)
    onChange({ ...planning, scenarios: scenarios.filter(item => item.id !== id) })
    if (left === id) setLeft('current')
    if (right === id) setRight('current')
    notify(`${scenario ? `“${scenario.name}”` : 'Scenario'} removed`)
  }

  return <div className="sc-page">
    <section className="sc-hero">
      <div>
        <div className="eyebrow">PLANNING · SAVED SCENARIOS</div>
        <h2>Keep two plans side by side.</h2>
        <p>A scenario stores the inputs you saved — salary, deductions, loans, holdings — and every figure is recomputed from them when you open it. Nothing here is a frozen result.</p>
      </div>
      <form className="sc-save" onSubmit={event => { event.preventDefault(); save() }}>
        <label>Name this scenario<input value={name} maxLength={60} onChange={event => setName(event.target.value)} placeholder={`Plan ${scenarios.length + 1}`} /></label>
        <button className="add-button" type="submit">Save current plan</button>
      </form>
    </section>

    {scenarios.length === 0 ? <section className="sc-empty">
      <h3>No saved scenarios yet.</h3>
      <p>Enter the numbers for one plan in the planners, save it here, then change something — a cheaper loan, a higher salary, one fewer holding — and save again. The comparison below shows what actually moved.</p>
    </section> : <>
      <section className="sc-list">
        <div className="sc-list-head"><div className="eyebrow">SAVED</div><small>{scenarios.length} of 20</small></div>
        {scenarios.map(scenario => {
          const summary = summaries.get(scenario.id)
          return <div className="sc-row" key={scenario.id}>
            <div className="sc-row-name"><b>{scenario.name}</b><small>saved {new Date(scenario.savedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
            <div className="sc-row-metrics">
              <div><small>PORTFOLIO</small><b>{money(summary?.portfolioValue ?? null)}</b></div>
              <div><small>TAX · NEW</small><b>{money(summary?.taxNew ?? null)}</b></div>
              <div><small>DEBT-FREE</small><b>{months(summary?.debtMonths ?? null)}</b></div>
              <div><small>FIRE</small><b>{fireText(summary)}</b></div>
            </div>
            <div className="sc-row-actions"><button type="button" className="secondary" onClick={() => apply(scenario.id)}>Load</button><button type="button" className="text-button" onClick={() => remove(scenario.id)}>Delete</button></div>
          </div>
        })}
      </section>

      <section className="sc-compare">
        <div className="sc-compare-head">
          <div><h3>Compare</h3><p className="sc-note">Current plan is always live. Pick any two saved scenarios, or a saved one against what you are editing now.</p></div>
          <div className="sc-pickers">
            <label>A<select value={left} onChange={event => setLeft(event.target.value)}>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
            <label>B<select value={right} onChange={event => setRight(event.target.value)}>{options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
          </div>
        </div>
        <table className="sc-table">
          <thead><tr><th>Measure</th><th>A</th><th>B</th><th>Difference</th></tr></thead>
          <tbody>{rows.map(row => {
            const better = row.delta === null || row.delta === 0 ? 'flat' : (row.delta < 0) === GOOD_WHEN_DOWN.has(row.key) ? 'better' : 'worse'
            return <tr key={row.key}>
              <td>{row.label}</td>
              <td>{format(row.kind, row.a)}</td>
              <td>{format(row.kind, row.b)}</td>
              <td className={`sc-delta ${better}`}>{row.delta === null ? '—' : row.kind === 'money' ? `${row.delta > 0 ? '+' : ''}${money(Math.abs(row.delta))}` : row.kind === 'months' ? `${row.delta > 0 ? '+' : ''}${Math.round(row.delta)} mo` : `${row.delta > 0 ? '+' : ''}${row.delta.toFixed(1)} yr`}</td>
            </tr>
          })}</tbody>
        </table>
        <p className="sc-note">Green means B is better than A for that measure. Tax, interest and payoff time are better when lower; portfolio value and savings are better when higher.</p>
      </section>
    </>}
  </div>
}
