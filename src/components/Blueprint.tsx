import { useEffect, useRef, useState } from 'react'

import { useLanguage } from '../i18n'

type ZoneId = 'core' | 'airgap' | 'sync' | 'products'

type Zone = {
  id: ZoneId
  label: string
  title: string
  spec: string
  metric: string
  color: string
}

const ZONES: Zone[] = [
  {
    id: 'airgap',
    label: 'ZONE 02',
    title: 'Airgap Perimeter',
    spec: 'Privacy & encryption layer. Data stays on the user machine by default. Zero mandatory cloud roundtrips.',
    metric: '0 KB CLOUD TELEMETRY',
    color: '#10B981',
  },
  {
    id: 'core',
    label: 'ZONE 01',
    title: 'Local Core',
    spec: 'Central vault/engine room. Zero-latency local SQLite/CRDT storage and on-device compute.',
    metric: '< 1ms LOCAL READ',
    color: '#FF5A1F',
  },
  {
    id: 'sync',
    label: 'ZONE 03',
    title: 'Sync Conduit',
    spec: 'Auxiliary dock. Illuminates only when syncing. End-to-end encrypted state reconciliation.',
    metric: 'E2E ENCRYPTED',
    color: '#10B981',
  },
  {
    id: 'products',
    label: 'ZONE 04',
    title: 'Product Wing',
    spec: 'Interactive bays for CensorisLabs tools and apps. Clean modular slots for demos and downloads.',
    metric: 'MODULAR BAYS',
    color: '#FF5A1F',
  },
]

export default function Blueprint() {
  const { t } = useLanguage()
  const [hovered, setHovered] = useState<ZoneId | null>(null)
  const [active, setActive] = useState<ZoneId | null>(null)
  const [view, setView] = useState<'schematic' | 'flow' | 'spec'>('schematic')
  const [offline, setOffline] = useState(false)
  const [cursor, setCursor] = useState({ x: 0, y: 0 })
  const svgRef = useRef<SVGSVGElement>(null)

  const focus = active ?? hovered
  const zone = ZONES.find((z) => z.id === focus) ?? ZONES[1]

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!svgRef.current) return
      const rect = svgRef.current.getBoundingClientRect()
      const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000)
      const y = Math.round(((e.clientY - rect.top) / rect.height) * 600)
      setCursor({ x: Math.max(0, Math.min(1000, x)), y: Math.max(0, Math.min(600, y)) })
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  const dim = (id: ZoneId) => (focus && focus !== id ? 0.35 : 1)

  return (
    <section className="bp-section" id="architecture" aria-labelledby="bp-title">
      <div className="bp-hud">
        <div>
          <p className="bp-eyebrow">{t('ARCHITECTURAL BLUEPRINT · LOCAL-FIRST SYSTEM', 'आर्किटेक्चरल ब्लूप्रिंट · लोकल-फ़र्स्ट सिस्टम')}</p>
          <h2 className="bp-title" id="bp-title">
            {t("Software that lives on your machine. Not someone else's server.", 'सॉफ़्टवेयर आपकी मशीन पर रहता है, किसी और के सर्वर पर नहीं।')}
          </h2>
        </div>
        <div className="bp-readout">
          <span>X: {cursor.x.toString().padStart(4, '0')}</span>
          <span>Y: {cursor.y.toString().padStart(4, '0')}</span>
          <span className={offline ? 'bp-offline' : 'bp-online'}>
            {offline ? '● OFFLINE · 100% OPERATIONAL' : '● SYSTEM: 100% LOCAL | LATENCY: 0.4ms'}
          </span>
        </div>
      </div>

      <div className="bp-canvas-wrap">
        <svg
          ref={svgRef}
          className="bp-canvas"
          viewBox="0 0 1000 600"
          role="img"
          aria-label="Interactive local-first architecture floorplan"
          focusable="false"
        >
          {/* grid */}
          <defs>
            <pattern id="bp-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            </pattern>
            <pattern id="bp-dots" width="40" height="40" patternUnits="userSpaceOnUse">
              <text x="2" y="12" fill="rgba(255,255,255,0.12)" fontSize="10" fontFamily="monospace">+</text>
            </pattern>
          </defs>
          <rect width="1000" height="600" fill="url(#bp-grid)" />
          <rect width="1000" height="600" fill="url(#bp-dots)" />

          {/* Airgap perimeter wall */}
          <g opacity={dim('airgap')} onMouseEnter={() => setHovered('airgap')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'airgap' ? null : 'airgap')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'airgap' ? null : 'airgap') } }} tabIndex={0} role="button" aria-label="Zone 02 Airgap Perimeter" style={{ cursor: 'pointer' }}>
            <rect x="40" y="40" width="920" height="520" fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="8 6" />
            <text x="50" y="30" fill="#10B981" fontSize="11" fontFamily="monospace" letterSpacing="2">ZONE 02 · AIRGAP PERIMETER</text>
          </g>

          {/* Local core vault */}
          <g opacity={dim('core')} onMouseEnter={() => setHovered('core')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'core' ? null : 'core')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'core' ? null : 'core') } }} tabIndex={0} role="button" aria-label="Zone 01 Local Core" style={{ cursor: 'pointer' }}>
            <rect x="360" y="180" width="280" height="240" fill="rgba(255,90,31,0.06)" stroke="#FF5A1F" strokeWidth="1.5" />
            <text x="375" y="205" fill="#FF5A1F" fontSize="11" fontFamily="monospace" letterSpacing="2">ZONE 01 · LOCAL CORE</text>
            <text x="375" y="230" fill="#F2F4F7" fontSize="14" fontFamily="sans-serif" fontWeight="600">SQLite / CRDT VAULT</text>
            <text x="375" y="255" fill="#7E8691" fontSize="11" fontFamily="monospace">ON-DEVICE COMPUTE</text>
            <rect x="380" y="280" width="240" height="6" fill="#FF5A1F" opacity="0.6" />
            <rect x="380" y="300" width="180" height="6" fill="#FF5A1F" opacity="0.4" />
            <rect x="380" y="320" width="210" height="6" fill="#FF5A1F" opacity="0.3" />
          </g>

          {/* Sync conduit dock */}
          <g opacity={dim('sync')} onMouseEnter={() => setHovered('sync')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'sync' ? null : 'sync')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'sync' ? null : 'sync') } }} tabIndex={0} role="button" aria-label="Zone 03 Sync Conduit" style={{ cursor: 'pointer' }}>
            <rect x="720" y="220" width="180" height="160" fill="rgba(16,185,129,0.05)" stroke="#10B981" strokeWidth="1.5" />
            <text x="735" y="245" fill="#10B981" fontSize="11" fontFamily="monospace" letterSpacing="2">ZONE 03 · SYNC CONDUIT</text>
            <text x="735" y="270" fill="#F2F4F7" fontSize="13" fontFamily="sans-serif" fontWeight="600">P2P MESH BRIDGE</text>
            <text x="735" y="292" fill="#7E8691" fontSize="11" fontFamily="monospace">E2E ENCRYPTED</text>
            {view === 'flow' && !offline && (
              <circle cx="810" cy="340" r="6" fill="#10B981">
                <animate attributeName="cx" values="735;900" dur="1.2s" repeatCount="indefinite" />
              </circle>
            )}
          </g>

          {/* Product wing bays */}
          <g opacity={dim('products')} onMouseEnter={() => setHovered('products')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'products' ? null : 'products')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'products' ? null : 'products') } }} tabIndex={0} role="button" aria-label="Zone 04 Product Wing" style={{ cursor: 'pointer' }}>
            <rect x="120" y="180" width="200" height="240" fill="rgba(255,90,31,0.04)" stroke="#FF5A1F" strokeWidth="1" />
            <text x="135" y="205" fill="#FF5A1F" fontSize="11" fontFamily="monospace" letterSpacing="2">ZONE 04 · PRODUCT WING</text>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x="135" y={225 + i * 48} width="170" height="36" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            ))}
            <text x="145" y="248" fill="#F2F4F7" fontSize="11" fontFamily="monospace">BAY 01 · ABSOLUTECAL</text>
            <text x="145" y="296" fill="#F2F4F7" fontSize="11" fontFamily="monospace">BAY 02 · ARTHASETU</text>
            <text x="145" y="344" fill="#F2F4F7" fontSize="11" fontFamily="monospace">BAY 03 · VESPER</text>
            <text x="145" y="392" fill="#F2F4F7" fontSize="11" fontFamily="monospace">BAY 04 · CENSORIS</text>
          </g>

          {/* Dimension line on hover */}
          {focus && (
            <g>
              <line x1="360" y1="160" x2="640" y2="160" stroke="#FF5A1F" strokeWidth="1" />
              <text x="500" y="150" textAnchor="middle" fill="#FF5A1F" fontSize="10" fontFamily="monospace" letterSpacing="2">
                {zone.metric}
              </text>
            </g>
          )}

          {/* data flow packets for core */}
          {view === 'flow' && !offline && (
            <circle cx="360" cy="300" r="5" fill="#FF5A1F">
              <animate attributeName="cx" values="360;640" dur="0.9s" repeatCount="indefinite" />
            </circle>
          )}
          {view === 'flow' && offline && (
            <text x="500" y="300" textAnchor="middle" fill="#10B981" fontSize="12" fontFamily="monospace">
              LOCAL PATH · UNINTERRUPTED
            </text>
          )}
        </svg>

        {/* CAD callout tooltip */}
        <div className="bp-callout">
          <p className="bp-callout__label">{zone.label}</p>
          <h3 className="bp-callout__title">{zone.title}</h3>
          <p className="bp-callout__spec">{zone.spec}</p>
          <p className="bp-callout__metric">{zone.metric}</p>
        </div>
      </div>

      {/* view switcher */}
      <div className="bp-switcher" role="tablist" aria-label="Blueprint view">
        {(['schematic', 'flow', 'spec'] as const).map((v, i) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            className={`bp-switch ${view === v ? 'bp-switch--active' : ''}`}
            onClick={() => setView(v)}
          >
            {`0${i + 1}. ${v.toUpperCase().replace('SCHEMATIC', 'SCHEMATIC VIEW').replace('FLOW', 'DATA FLOW VIEW').replace('SPEC', 'SPEC SHEET VIEW')}`}
          </button>
        ))}
      </div>

      {/* active zone drawer */}
      {active && (
        <div className="bp-drawer" role="dialog" aria-label="Zone details">
          <div className="bp-drawer__head">
            <span>{zone.label} · {zone.title}</span>
            <button onClick={() => setActive(null)} aria-label="Close">✕</button>
          </div>
          <p>{zone.spec}</p>
          <div className="bp-drawer__toggles">
            <label className="bp-toggle">
              <input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} />
              <span>SIMULATE OFFLINE MODE</span>
            </label>
            <p className="bp-drawer__note">
              Toggle network off. The local-first system continues at 100% speed while cloud-dependent competitors flatline.
            </p>
          </div>
          {active === 'products' && (
            <a className="bp-link" href="#/apps">EXPLORE BUILDS ↗</a>
          )}
        </div>
      )}
    </section>
  )
}
