import { useEffect, useRef, useState } from 'react'

import { useLanguage } from '../i18n'

type ZoneId = 'core' | 'airgap' | 'sync' | 'products'

type Zone = {
  id: ZoneId
  label: string
  title: string
  titleHi: string
  spec: string
  specHi: string
  metric: string
  metricHi: string
  color: string
}

const ZONES: Zone[] = [
  {
    id: 'airgap',
    label: 'ZONE 02',
    title: 'Airgap Perimeter',
    titleHi: 'एयरगैप परिधि',
    spec: 'Privacy & encryption layer. Data stays on the user machine by default. Zero mandatory cloud roundtrips.',
    specHi: 'प्राइवेसी और एन्क्रिप्शन परत। डेटा डिफ़ॉल्ट रूप से उपयोगकर्ता की मशीन पर रहता है। कोई अनिवार्य क्लाउड चक्कर नहीं।',
    metric: '0 KB CLOUD TELEMETRY',
    metricHi: '0 KB क्लाउड टेलीमेट्री',
    color: '#10B981',
  },
  {
    id: 'core',
    label: 'ZONE 01',
    title: 'Local Core',
    titleHi: 'लोकल कोर',
    spec: 'Central vault/engine room. Zero-latency local SQLite/CRDT storage and on-device compute.',
    specHi: 'केंद्रीय वॉल्ट/इंजन कक्ष। शून्य-लेटेंसी लोकल SQLite/CRDT स्टोरेज और डिवाइस पर गणना।',
    metric: '< 1ms LOCAL READ',
    metricHi: '< 1ms लोकल रीड',
    color: '#FF5A1F',
  },
  {
    id: 'sync',
    label: 'ZONE 03',
    title: 'Sync Conduit',
    titleHi: 'सिंक कंड्यूट',
    spec: 'Auxiliary dock. Illuminates only when syncing. End-to-end encrypted state reconciliation.',
    specHi: 'सहायक डॉक। सिर्फ़ सिंक के समय जलता है। एंड-टू-एंड एन्क्रिप्टेड स्टेट मिलान।',
    metric: 'E2E ENCRYPTED',
    metricHi: 'E2E एन्क्रिप्टेड',
    color: '#10B981',
  },
  {
    id: 'products',
    label: 'ZONE 04',
    title: 'Product Wing',
    titleHi: 'प्रोडक्ट विंग',
    spec: 'Interactive bays for CensorisLabs tools and apps. Clean modular slots for demos and downloads.',
    specHi: 'CensorisLabs औज़ारों और ऐप के लिए इंटरैक्टिव बे। डेमो और डाउनलोड के लिए साफ़ मॉड्यूलर स्लॉट।',
    metric: 'MODULAR BAYS',
    metricHi: 'मॉड्यूलर बे',
    color: '#FF5A1F',
  },
]

export default function Blueprint() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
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
            {offline ? `● ${t('OFFLINE · 100% OPERATIONAL', 'ऑफ़लाइन · 100% चालू')}` : `● ${t('SYSTEM: 100% LOCAL | LATENCY: 0.4ms', 'सिस्टम: 100% लोकल | लेटेंसी: 0.4ms')}`}
          </span>
        </div>
      </div>

      <div className="bp-canvas-wrap">
        <svg
          ref={svgRef}
          className="bp-canvas"
          viewBox="0 0 1000 600"
          role="img"
          aria-label={t('Interactive local-first architecture floorplan', 'इंटरैक्टिव लोकल-फ़र्स्ट आर्किटेक्चर फ़्लोरप्लान')}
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
          <g opacity={dim('airgap')} onMouseEnter={() => setHovered('airgap')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'airgap' ? null : 'airgap')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'airgap' ? null : 'airgap') } }} tabIndex={0} role="button" aria-label={t('Zone 02 Airgap Perimeter', 'ज़ोन 02 एयरगैप परिधि')} style={{ cursor: 'pointer' }}>
            <rect x="40" y="40" width="920" height="520" fill="none" stroke="#10B981" strokeWidth="2" strokeDasharray="8 6" />
            <text x="50" y="30" fill="#10B981" fontSize="11" fontFamily="monospace" letterSpacing="2">{showHi ? 'ज़ोन 02 · एयरगैप परिधि' : 'ZONE 02 · AIRGAP PERIMETER'}</text>
          </g>

          {/* Local core vault */}
          <g opacity={dim('core')} onMouseEnter={() => setHovered('core')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'core' ? null : 'core')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'core' ? null : 'core') } }} tabIndex={0} role="button" aria-label={t('Zone 01 Local Core', 'ज़ोन 01 लोकल कोर')} style={{ cursor: 'pointer' }}>
            <rect x="360" y="180" width="280" height="240" fill="rgba(255,90,31,0.06)" stroke="#FF5A1F" strokeWidth="1.5" />
            <text x="375" y="205" fill="#FF5A1F" fontSize="11" fontFamily="monospace" letterSpacing="2">{showHi ? 'ज़ोन 01 · लोकल कोर' : 'ZONE 01 · LOCAL CORE'}</text>
            <text x="375" y="230" fill="#F2F4F7" fontSize="14" fontFamily="sans-serif" fontWeight="600">{showHi ? 'SQLite / CRDT वॉल्ट' : 'SQLite / CRDT VAULT'}</text>
            <text x="375" y="255" fill="#7E8691" fontSize="11" fontFamily="monospace">{showHi ? 'डिवाइस पर गणना' : 'ON-DEVICE COMPUTE'}</text>
            <rect x="380" y="280" width="240" height="6" fill="#FF5A1F" opacity="0.6" />
            <rect x="380" y="300" width="180" height="6" fill="#FF5A1F" opacity="0.4" />
            <rect x="380" y="320" width="210" height="6" fill="#FF5A1F" opacity="0.3" />
          </g>

          {/* Sync conduit dock */}
          <g opacity={dim('sync')} onMouseEnter={() => setHovered('sync')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'sync' ? null : 'sync')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'sync' ? null : 'sync') } }} tabIndex={0} role="button" aria-label={t('Zone 03 Sync Conduit', 'ज़ोन 03 सिंक कंड्यूट')} style={{ cursor: 'pointer' }}>
            <rect x="720" y="220" width="180" height="160" fill="rgba(16,185,129,0.05)" stroke="#10B981" strokeWidth="1.5" />
            <text x="735" y="245" fill="#10B981" fontSize="11" fontFamily="monospace" letterSpacing="2">{showHi ? 'ज़ोन 03 · सिंक कंड्यूट' : 'ZONE 03 · SYNC CONDUIT'}</text>
            <text x="735" y="270" fill="#F2F4F7" fontSize="13" fontFamily="sans-serif" fontWeight="600">{showHi ? 'P2P मेश ब्रिज' : 'P2P MESH BRIDGE'}</text>
            <text x="735" y="292" fill="#7E8691" fontSize="11" fontFamily="monospace">{showHi ? 'E2E एन्क्रिप्टेड' : 'E2E ENCRYPTED'}</text>
            {view === 'flow' && !offline && (
              <circle cx="810" cy="340" r="6" fill="#10B981">
                <animate attributeName="cx" values="735;900" dur="1.2s" repeatCount="indefinite" />
              </circle>
            )}
          </g>

          {/* Product wing bays */}
          <g opacity={dim('products')} onMouseEnter={() => setHovered('products')} onMouseLeave={() => setHovered(null)} onClick={() => setActive(active === 'products' ? null : 'products')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActive(active === 'products' ? null : 'products') } }} tabIndex={0} role="button" aria-label={t('Zone 04 Product Wing', 'ज़ोन 04 प्रोडक्ट विंग')} style={{ cursor: 'pointer' }}>
            <rect x="120" y="180" width="200" height="240" fill="rgba(255,90,31,0.04)" stroke="#FF5A1F" strokeWidth="1" />
            <text x="135" y="205" fill="#FF5A1F" fontSize="11" fontFamily="monospace" letterSpacing="2">{showHi ? 'ज़ोन 04 · प्रोडक्ट विंग' : 'ZONE 04 · PRODUCT WING'}</text>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x="135" y={225 + i * 48} width="170" height="36" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
            ))}
            <text x="145" y="248" fill="#F2F4F7" fontSize="11" fontFamily="monospace">{showHi ? 'बे 01 · ABSOLUTECAL' : 'BAY 01 · ABSOLUTECAL'}</text>
            <text x="145" y="296" fill="#F2F4F7" fontSize="11" fontFamily="monospace">{showHi ? 'बे 02 · ARTHASETU' : 'BAY 02 · ARTHASETU'}</text>
            <text x="145" y="344" fill="#F2F4F7" fontSize="11" fontFamily="monospace">{showHi ? 'बे 03 · VESPER' : 'BAY 03 · VESPER'}</text>
            <text x="145" y="392" fill="#F2F4F7" fontSize="11" fontFamily="monospace">{showHi ? 'बे 04 · CENSORIS' : 'BAY 04 · CENSORIS'}</text>
          </g>

          {/* Dimension line on hover */}
          {focus && (
            <g>
              <line x1="360" y1="160" x2="640" y2="160" stroke="#FF5A1F" strokeWidth="1" />
              <text x="500" y="150" textAnchor="middle" fill="#FF5A1F" fontSize="10" fontFamily="monospace" letterSpacing="2">
                {showHi ? zone.metricHi : zone.metric}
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
              {showHi ? 'लोकल पथ · निर्बाध' : 'LOCAL PATH · UNINTERRUPTED'}
            </text>
          )}
        </svg>

        {/* CAD callout tooltip */}
        <div className="bp-callout">
          <p className="bp-callout__label">{showHi ? zone.label.replace('ZONE', 'ज़ोन') : zone.label}</p>
          <h3 className="bp-callout__title">{showHi ? zone.titleHi : zone.title}</h3>
          <p className="bp-callout__spec">{showHi ? zone.specHi : zone.spec}</p>
          <p className="bp-callout__metric">{showHi ? zone.metricHi : zone.metric}</p>
        </div>
      </div>

      {/* view switcher */}
      <div className="bp-switcher" role="tablist" aria-label={t('Blueprint view', 'ब्लूप्रिंट दृश्य')}>
        {([
          ['schematic', 'SCHEMATIC VIEW', 'योजना दृश्य'],
          ['flow', 'DATA FLOW VIEW', 'डेटा प्रवाह दृश्य'],
          ['spec', 'SPEC SHEET VIEW', 'स्पेक शीट दृश्य'],
        ] as const).map(([value, english, hindi], index) => (
          <button
            key={value}
            role="tab"
            aria-selected={view === value}
            className={`bp-switch ${view === value ? 'bp-switch--active' : ''}`}
            onClick={() => setView(value)}
          >
            {`0${index + 1}. ${t(english, hindi)}`}
          </button>
        ))}
      </div>

      {/* active zone drawer */}
      {active && (
        <div className="bp-drawer" role="dialog" aria-label={t('Zone details', 'ज़ोन विवरण')}>
          <div className="bp-drawer__head">
            <span>{showHi ? zone.label.replace('ZONE', 'ज़ोन') : zone.label} · {showHi ? zone.titleHi : zone.title}</span>
            <button onClick={() => setActive(null)} aria-label={t('Close', 'बंद करें')}>✕</button>
          </div>
          <p>{showHi ? zone.specHi : zone.spec}</p>
          <div className="bp-drawer__toggles">
            <label className="bp-toggle">
              <input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} />
              <span>{t('SIMULATE OFFLINE MODE', 'ऑफ़लाइन मोड दिखाएँ')}</span>
            </label>
            <p className="bp-drawer__note">
              {t('Toggle network off. The local-first system continues at 100% speed while cloud-dependent competitors flatline.', 'नेटवर्क बंद करें। लोकल-फ़र्स्ट सिस्टम 100% गति से चलता रहता है, जबकि क्लाउड-निर्भर प्रतिस्पर्धी रुक जाते हैं।')}
            </p>
          </div>
          {active === 'products' && (
            <a className="bp-link" href="#/apps">{t('EXPLORE BUILDS', 'बिल्ड देखें')} ↗</a>
          )}
        </div>
      )}
    </section>
  )
}
