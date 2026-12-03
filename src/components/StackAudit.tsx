import { useEffect, useMemo, useState } from 'react'

type OptionId = 'local' | 'export' | 'cloud' | 'unsure'

type ToolRow = { id: string; label: string; examples: string; recommendation: string; href?: string }

const OPTIONS: { id: OptionId; label: string; score: number }[] = [
  { id: 'local', label: 'On-device', score: 100 },
  { id: 'export', label: 'Cloud + export', score: 60 },
  { id: 'cloud', label: 'Cloud only', score: 20 },
  { id: 'unsure', label: 'Not sure', score: 0 },
]

const TOOLS: ToolRow[] = [
  { id: 'notes', label: 'Notes & documents', examples: 'Notes, docs, journals', recommendation: 'Move active notes to plain Markdown or a local app, and keep an encrypted backup.' },
  { id: 'photos', label: 'Photos & files', examples: 'Camera roll, drives, backups', recommendation: 'Keep a second copy on a drive you own; cloud backup alone is not a backup.' },
  { id: 'money', label: 'Money & bills', examples: 'Budgets, banking, tax', recommendation: 'Use a local ledger and export a JSON backup monthly.', href: '#/apps/arthasetu' },
  { id: 'health', label: 'Health & fitness', examples: 'Meals, workouts, sleep', recommendation: 'Prefer a tracker that works offline and does not require an account.', href: '#/apps/calorie-calculator' },
  { id: 'reading', label: 'Books & reading', examples: 'Library, highlights, progress', recommendation: 'Keep your library and highlights exportable; try the offline Reading Tracker.', href: '#/apps/reading-tracker' },
  { id: 'passwords', label: 'Passwords & keys', examples: 'Vaults, 2FA, recovery codes', recommendation: 'Use a local-first vault and store recovery codes offline, not only in the vault.' },
  { id: 'email', label: 'Email & calendar', examples: 'Inbox, events, contacts', recommendation: 'Export mail and calendar regularly; keep a local copy of contacts.' },
  { id: 'code', label: 'Code & projects', examples: 'Repos, issues, build artifacts', recommendation: 'Keep a local Git mirror and test that you can build without the forge.', href: '#/apps' },
]

const DEFAULT_CHOICES: Record<string, OptionId> = Object.fromEntries(TOOLS.map(tool => [tool.id, 'cloud']))

function parseAudit(value?: string | null) {
  if (!value) return null
  const next: Record<string, OptionId> = {}
  for (const pair of value.split(',')) {
    const [id, choice] = pair.split(':')
    if (TOOLS.some(tool => tool.id === id) && OPTIONS.some(option => option.id === choice)) next[id] = choice as OptionId
  }
  return Object.keys(next).length ? next : null
}

function gradeFor(score: number) {
  if (score >= 85) return { grade: 'SOVEREIGN', color: '#10B981', line: 'Your stack mostly works without permission from a server.' }
  if (score >= 60) return { grade: 'MIXED', color: '#FF5A1F', line: 'You own some of it. The rest still depends on someone else staying online.' }
  if (score >= 35) return { grade: 'RENTED', color: '#FF5A1F', line: 'Most of your daily tools stop working when the network or the vendor does.' }
  return { grade: 'CLOUD-NATIVE', color: '#FF5A1F', line: 'Almost everything in this list lives on someone else’s machine.' }
}

export default function StackAudit() {
  const [choices, setChoices] = useState<Record<string, OptionId>>(() => {
    try {
      const fromUrl = parseAudit(new URLSearchParams(window.location.search).get('audit'))
      if (fromUrl) return { ...DEFAULT_CHOICES, ...fromUrl }
      const saved = localStorage.getItem('censorislabs-stack-audit')
      return saved ? { ...DEFAULT_CHOICES, ...JSON.parse(saved) } : DEFAULT_CHOICES
    } catch {
      return DEFAULT_CHOICES
    }
  })
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    localStorage.setItem('censorislabs-stack-audit', JSON.stringify(choices))
    if (!window.location.hash.startsWith('#audit')) return
    const params = new URLSearchParams(window.location.search)
    params.set('audit', TOOLS.map(tool => `${tool.id}:${choices[tool.id]}`).join(','))
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}#audit`)
  }, [choices])

  const score = useMemo(() => Math.round(TOOLS.reduce((total, tool) => {
    const option = OPTIONS.find(item => item.id === choices[tool.id]) ?? OPTIONS[3]
    return total + option.score
  }, 0) / TOOLS.length), [choices])

  const grade = gradeFor(score)
  const weak = TOOLS.filter(tool => (OPTIONS.find(item => item.id === choices[tool.id])?.score ?? 0) < 60)

  const share = async () => {
    try {
      const params = new URLSearchParams(window.location.search)
      params.set('audit', TOOLS.map(tool => `${tool.id}:${choices[tool.id]}`).join(','))
      const url = `${window.location.origin}${window.location.pathname}?${params.toString()}#audit`
      window.history.replaceState(null, '', url)
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const card = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 630
    const context = canvas.getContext('2d')
    if (!context) return
    context.fillStyle = '#0A0B0D'
    context.fillRect(0, 0, 1200, 630)
    context.strokeStyle = 'rgba(255,255,255,0.05)'
    for (let x = 0; x < 1200; x += 48) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, 630); context.stroke() }
    for (let y = 0; y < 630; y += 48) { context.beginPath(); context.moveTo(0, y); context.lineTo(1200, y); context.stroke() }
    context.strokeStyle = '#FF5A1F'
    context.lineWidth = 2
    context.strokeRect(40, 40, 1120, 550)
    context.fillStyle = '#10B981'
    context.font = 'monospace 20px'
    context.fillText('CENSORISLABS // LOCAL-FIRST STACK AUDIT', 80, 110)
    context.fillStyle = grade.color
    context.font = 'bold 150px monospace'
    context.fillText(`${score}`, 80, 300)
    context.font = 'bold 34px monospace'
    context.fillText(grade.grade, 84, 360)
    context.fillStyle = '#9AA3AF'
    context.font = '24px monospace'
    const summary = grade.line.length > 58 ? `${grade.line.slice(0, 58)}…` : grade.line
    context.fillText(summary, 84, 420)
    context.fillStyle = '#7E8691'
    context.font = '20px monospace'
    context.fillText(`WEAK SPOTS: ${weak.length ? weak.map(tool => tool.label).slice(0, 3).join(' · ') : 'NONE'}`, 84, 490)
    context.fillText('CHECK YOUR OWN STACK AT CENSORISLABS.ONLINE', 84, 550)
    const link = document.createElement('a')
    link.download = `censorislabs-stack-${score}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <section className="bp-section" id="audit" aria-labelledby="audit-title">
      <div className="container">
        <p className="bp-eyebrow">SELF-AUDIT · LOCAL-FIRST STACK</p>
        <h2 className="bp-title bp-title--sm" id="audit-title">How much of your stack survives without the cloud?</h2>
        <p className="bp-history__lede">
          Pick how each part of your daily software actually behaves. The score is calculated in this browser
          and saved locally — no account, no server, no survey.
        </p>

        <div className="bp-audit">
          <div className="bp-audit__rows" role="group" aria-label="Software stack checklist">
            {TOOLS.map(tool => {
              const value = choices[tool.id]
              const option = OPTIONS.find(item => item.id === value) ?? OPTIONS[3]
              return (
                <div className="bp-audit__row" key={tool.id}>
                  <div className="bp-audit__meta">
                    <label htmlFor={`audit-${tool.id}`}>{tool.label}</label>
                    <span>{tool.examples}</span>
                  </div>
                  <div className={`bp-audit__meter bp-audit__meter--${value}`} aria-hidden="true">
                    <span style={{ width: `${option.score}%` }} />
                  </div>
                  <select
                    id={`audit-${tool.id}`}
                    value={value}
                    onChange={event => setChoices(current => ({ ...current, [tool.id]: event.target.value as OptionId }))}
                  >
                    {OPTIONS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </div>
              )
            })}
          </div>

          <aside className="bp-audit__score" aria-live="polite">
            <p className="bp-audit__score-label">SOVEREIGNTY SCORE</p>
            <p className="bp-audit__number" style={{ color: grade.color }}>{score}<span>/100</span></p>
            <p className="bp-audit__grade" style={{ color: grade.color }}>{grade.grade}</p>
            <p className="bp-audit__line">{grade.line}</p>
            <div className="bp-audit__bar" aria-hidden="true"><span style={{ width: `${score}%`, background: grade.color }} /></div>

            <p className="bp-audit__weak-label">{weak.length ? `WEAK SPOTS · ${weak.length}` : 'NO WEAK SPOTS'}</p>
            {weak.length > 0 ? (
              <ul className="bp-audit__weak">
                {weak.slice(0, 4).map(tool => <li key={tool.id}>{tool.label}</li>)}
              </ul>
            ) : (
              <p className="bp-audit__line">Every listed category is on-device or exportable. Keep a backup you control.</p>
            )}

            {weak.length > 0 && (
              <div className="bp-audit__next">
                <p className="bp-audit__weak-label">NEXT ACTION</p>
                <p>{weak[0].recommendation}</p>
                {weak[0].href && <a className="bp-link bp-link--sm" href={weak[0].href}>RELEVANT APP ↗</a>}
              </div>
            )}

            <div className="bp-audit__actions">
              <button type="button" className="bp-btn" onClick={share}>{copied ? '[ LINK COPIED ]' : '[ SHARE RESULT ]'}</button>
              <button type="button" className="bp-btn" onClick={card}>[ DOWNLOAD CARD ]</button>
              <button type="button" className="bp-btn" onClick={() => setChoices(DEFAULT_CHOICES)}>[ RESET ]</button>
            </div>
            <p className="bp-audit__note">Saved in localStorage and encoded in this URL. Clearing site data clears the audit.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
