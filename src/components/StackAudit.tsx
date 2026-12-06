import { useEffect, useMemo, useState } from 'react'

import { useLanguage } from '../i18n'

type OptionId = 'local' | 'export' | 'cloud' | 'unsure'

type ToolRow = {
  id: string
  label: string
  labelHi: string
  examples: string
  examplesHi: string
  recommendation: string
  recommendationHi: string
  href?: string
}

const OPTIONS: { id: OptionId; label: string; labelHi: string; score: number }[] = [
  { id: 'local', label: 'On-device', labelHi: 'डिवाइस पर', score: 100 },
  { id: 'export', label: 'Cloud + export', labelHi: 'क्लाउड + निर्यात', score: 60 },
  { id: 'cloud', label: 'Cloud only', labelHi: 'सिर्फ़ क्लाउड', score: 20 },
  { id: 'unsure', label: 'Not sure', labelHi: 'पता नहीं', score: 0 },
]

const TOOLS: ToolRow[] = [
  {
    id: 'notes',
    label: 'Notes & documents',
    labelHi: 'नोट्स और दस्तावेज़',
    examples: 'Notes, docs, journals',
    examplesHi: 'नोट्स, डॉक्स, जर्नल',
    recommendation: 'Move active notes to plain Markdown or a local app, and keep an encrypted backup.',
    recommendationHi: 'सक्रिय नोट्स को सादे Markdown या लोकल ऐप में ले जाएँ, और एन्क्रिप्टेड बैकअप रखें।',
  },
  {
    id: 'photos',
    label: 'Photos & files',
    labelHi: 'फ़ोटो और फ़ाइलें',
    examples: 'Camera roll, drives, backups',
    examplesHi: 'कैमरा रोल, ड्राइव, बैकअप',
    recommendation: 'Keep a second copy on a drive you own; cloud backup alone is not a backup.',
    recommendationHi: 'अपनी ड्राइव पर दूसरी कॉपी रखें; सिर्फ़ क्लाउड बैकअप बैकअप नहीं है।',
  },
  {
    id: 'money',
    label: 'Money & bills',
    labelHi: 'पैसा और बिल',
    examples: 'Budgets, banking, tax',
    examplesHi: 'बजट, बैंकिंग, कर',
    recommendation: 'Use a local ledger and export a JSON backup monthly.',
    recommendationHi: 'लोकल लेजर इस्तेमाल करें और हर महीने JSON बैकअप निर्यात करें।',
    href: '#/apps/arthasetu',
  },
  {
    id: 'health',
    label: 'Health & fitness',
    labelHi: 'स्वास्थ्य और फ़िटनेस',
    examples: 'Meals, workouts, sleep',
    examplesHi: 'भोजन, वर्कआउट, नींद',
    recommendation: 'Prefer a tracker that works offline and does not require an account.',
    recommendationHi: 'ऐसा ट्रैकर चुनें जो ऑफ़लाइन चले और खाता न माँगे।',
    href: '#/apps/calorie-calculator',
  },
  {
    id: 'reading',
    label: 'Books & reading',
    labelHi: 'किताबें और पठन',
    examples: 'Library, highlights, progress',
    examplesHi: 'लाइब्रेरी, हाइलाइट्स, प्रगति',
    recommendation: 'Keep your library and highlights exportable; try the offline Reading Tracker.',
    recommendationHi: 'अपनी लाइब्रेरी और हाइलाइट्स निर्यात योग्य रखें; ऑफ़लाइन Reading Tracker आज़माएँ।',
    href: '#/apps/reading-tracker',
  },
  {
    id: 'passwords',
    label: 'Passwords & keys',
    labelHi: 'पासवर्ड और कुंजियाँ',
    examples: 'Vaults, 2FA, recovery codes',
    examplesHi: 'वॉल्ट, 2FA, रिकवरी कोड',
    recommendation: 'Use a local-first vault and store recovery codes offline, not only in the vault.',
    recommendationHi: 'लोकल-फ़र्स्ट वॉल्ट इस्तेमाल करें और रिकवरी कोड वॉल्ट में ही नहीं, ऑफ़लाइन भी रखें।',
  },
  {
    id: 'email',
    label: 'Email & calendar',
    labelHi: 'ईमेल और कैलेंडर',
    examples: 'Inbox, events, contacts',
    examplesHi: 'इनबॉक्स, ईवेंट, संपर्क',
    recommendation: 'Export mail and calendar regularly; keep a local copy of contacts.',
    recommendationHi: 'मेल और कैलेंडर नियमित निर्यात करें; संपर्कों की लोकल कॉपी रखें।',
  },
  {
    id: 'code',
    label: 'Code & projects',
    labelHi: 'कोड और प्रोजेक्ट',
    examples: 'Repos, issues, build artifacts',
    examplesHi: 'रेपो, इश्यू, बिल्ड आर्टिफ़ैक्ट',
    recommendation: 'Keep a local Git mirror and test that you can build without the forge.',
    recommendationHi: 'लोकल Git मिरर रखें और बिना फ़ोर्ज के बिल्ड होना जाँचें।',
    href: '#/apps',
  },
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
  if (score >= 85) {
    return {
      grade: 'SOVEREIGN',
      gradeHi: 'संप्रभु',
      color: '#10B981',
      line: 'Your stack mostly works without permission from a server.',
      lineHi: 'आपका स्टैक ज़्यादातर बिना सर्वर की अनुमति के चलता है।',
    }
  }
  if (score >= 60) {
    return {
      grade: 'MIXED',
      gradeHi: 'मिश्रित',
      color: '#FF5A1F',
      line: 'You own some of it. The rest still depends on someone else staying online.',
      lineHi: 'इसका कुछ हिस्सा आपका है। बाकी अब भी किसी और के ऑनलाइन रहने पर टिका है।',
    }
  }
  if (score >= 35) {
    return {
      grade: 'RENTED',
      gradeHi: 'किराए पर',
      color: '#FF5A1F',
      line: 'Most of your daily tools stop working when the network or the vendor does.',
      lineHi: 'आपके ज़्यादातर रोज़मर्रा के औज़ार नेटवर्क या विक्रेता के बंद होते ही रुक जाते हैं।',
    }
  }
  return {
    grade: 'CLOUD-NATIVE',
    gradeHi: 'क्लाउड-नेटिव',
    color: '#FF5A1F',
    line: 'Almost everything in this list lives on someone else’s machine.',
    lineHi: 'इस सूची का लगभग सब कुछ किसी और की मशीन पर रहता है।',
  }
}

export default function StackAudit() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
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
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle')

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
      setShareState('copied')
      window.setTimeout(() => setShareState('idle'), 1600)
    } catch {
      setShareState('failed')
      window.setTimeout(() => setShareState('idle'), 2400)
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
    context.fillText(showHi ? 'CENSORISLABS // लोकल-फ़र्स्ट स्टैक ऑडिट' : 'CENSORISLABS // LOCAL-FIRST STACK AUDIT', 80, 110)
    context.fillStyle = grade.color
    context.font = 'bold 150px monospace'
    context.fillText(`${score}`, 80, 300)
    context.font = 'bold 34px monospace'
    context.fillText(showHi ? grade.gradeHi : grade.grade, 84, 360)
    context.fillStyle = '#9AA3AF'
    context.font = '24px monospace'
    const line = showHi ? grade.lineHi : grade.line
    const summary = line.length > 58 ? `${line.slice(0, 58)}…` : line
    context.fillText(summary, 84, 420)
    context.fillStyle = '#7E8691'
    context.font = '20px monospace'
    const weakLabels = weak.map(tool => showHi ? tool.labelHi : tool.label).slice(0, 3).join(' · ')
    const weakLine = showHi ? `कमज़ोर हिस्से: ${weak.length ? weakLabels : 'कोई नहीं'}` : `WEAK SPOTS: ${weak.length ? weakLabels : 'NONE'}`
    context.fillText(weakLine, 84, 490)
    context.fillText(showHi ? 'अपना स्टैक censorislabs.online पर जाँचें' : 'CHECK YOUR OWN STACK AT CENSORISLABS.ONLINE', 84, 550)
    const link = document.createElement('a')
    link.download = `censorislabs-stack-${score}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
  }

  return (
    <section className="bp-section" id="audit" aria-labelledby="audit-title">
      <div className="container">
        <p className="bp-eyebrow">{t('SELF-AUDIT · LOCAL-FIRST STACK', 'स्व-ऑडिट · लोकल-फ़र्स्ट स्टैक')}</p>
        <h2 className="bp-title bp-title--sm" id="audit-title">{t('How much of your stack survives without the cloud?', 'क्लाउड के बिना आपका कितना स्टैक चलता रहता है?')}</h2>
        <p className="bp-history__lede">
          {t('Pick how each part of your daily software actually behaves. The score is calculated in this browser and saved locally — no account, no server, no survey.', 'चुनें कि आपके रोज़मर्रा के सॉफ़्टवेयर का हर हिस्सा असल में कैसा व्यवहार करता है। स्कोर इसी ब्राउज़र में बनता है और लोकल सहेजा जाता है — कोई खाता, सर्वर या सर्वे नहीं।')}
        </p>

        <div className="bp-audit">
          <div className="bp-audit__rows" role="group" aria-label={t('Software stack checklist', 'सॉफ़्टवेयर स्टैक सूची')}>
            {TOOLS.map(tool => {
              const value = choices[tool.id]
              const option = OPTIONS.find(item => item.id === value) ?? OPTIONS[3]
              return (
                <div className="bp-audit__row" key={tool.id}>
                  <div className="bp-audit__meta">
                    <label htmlFor={`audit-${tool.id}`}>{showHi ? tool.labelHi : tool.label}</label>
                    <span>{showHi ? tool.examplesHi : tool.examples}</span>
                  </div>
                  <div className={`bp-audit__meter bp-audit__meter--${value}`} aria-hidden="true">
                    <span style={{ width: `${option.score}%` }} />
                  </div>
                  <select
                    id={`audit-${tool.id}`}
                    value={value}
                    onChange={event => setChoices(current => ({ ...current, [tool.id]: event.target.value as OptionId }))}
                  >
                    {OPTIONS.map(item => <option key={item.id} value={item.id}>{showHi ? item.labelHi : item.label}</option>)}
                  </select>
                </div>
              )
            })}
          </div>

          <aside className="bp-audit__score" aria-live="polite">
            <p className="bp-audit__score-label">{t('SOVEREIGNTY SCORE', 'संप्रभुता स्कोर')}</p>
            <p className="bp-audit__number" style={{ color: grade.color }}>{score}<span>/100</span></p>
            <p className="bp-audit__grade" style={{ color: grade.color }}>{showHi ? grade.gradeHi : grade.grade}</p>
            <p className="bp-audit__line">{showHi ? grade.lineHi : grade.line}</p>
            <div className="bp-audit__bar" aria-hidden="true"><span style={{ width: `${score}%`, background: grade.color }} /></div>

            <p className="bp-audit__weak-label">{weak.length ? `${t('WEAK SPOTS', 'कमज़ोर हिस्से')} · ${weak.length}` : t('NO WEAK SPOTS', 'कोई कमज़ोर हिस्सा नहीं')}</p>
            {weak.length > 0 ? (
              <ul className="bp-audit__weak">
                {weak.slice(0, 4).map(tool => <li key={tool.id}>{showHi ? tool.labelHi : tool.label}</li>)}
              </ul>
            ) : (
              <p className="bp-audit__line">{t('Every listed category is on-device or exportable. Keep a backup you control.', 'सूची की हर श्रेणी डिवाइस पर है या निर्यात योग्य है। अपने नियंत्रण वाला बैकअप रखें।')}</p>
            )}

            {weak.length > 0 && (
              <div className="bp-audit__next">
                <p className="bp-audit__weak-label">{t('NEXT ACTION', 'अगला कदम')}</p>
                <p>{showHi ? weak[0].recommendationHi : weak[0].recommendation}</p>
                {weak[0].href && <a className="bp-link bp-link--sm" href={weak[0].href}>{t('RELEVANT APP', 'संबंधित ऐप')} ↗</a>}
              </div>
            )}

            <div className="bp-audit__actions">
              <button type="button" className="bp-btn" onClick={share}>
                {shareState === 'copied' ? t('[ LINK COPIED ]', '[ लिंक कॉपी हुआ ]') : shareState === 'failed' ? t('[ COPY FAILED ]', '[ कॉपी नहीं हुई ]') : t('[ SHARE RESULT ]', '[ परिणाम साझा करें ]')}
              </button>
              <button type="button" className="bp-btn" onClick={card}>{t('[ DOWNLOAD CARD ]', '[ कार्ड डाउनलोड करें ]')}</button>
              <button type="button" className="bp-btn" onClick={() => setChoices(DEFAULT_CHOICES)}>{t('[ RESET ]', '[ रीसेट ]')}</button>
            </div>
            <p className="bp-audit__note">{t('Saved in localStorage and encoded in this URL. Clearing site data clears the audit.', 'localStorage में सहेजा और इस URL में एन्कोड होता है। साइट डेटा साफ़ करने पर ऑडिट भी साफ़ हो जाता है।')}</p>
          </aside>
        </div>
      </div>
    </section>
  )
}
