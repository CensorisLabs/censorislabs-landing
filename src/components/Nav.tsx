import { useEffect, useState } from 'react'

import { useLanguage } from '../i18n'
import { NAVIGATE_EVENT, readLocation } from '../lib/router'

function getSavedTheme() {
  const saved = localStorage.getItem('censorislabs-site-theme')
  if (saved === 'imperial' || saved === 'obsidian') return 'lime'
  if (saved === 'ocean') return 'teal'
  if (saved === 'violet' || saved === 'amethyst') return 'mint'
  if (saved === 'ember') return 'sand'
  return ['lime', 'mint', 'teal', 'sand'].includes(saved || '') ? saved! : 'lime'
}

const MORE = [
  ['/eras', 'ERAS'],
  ['/play', 'PLAY'],
  ['/compare', 'COMPARE'],
  ['/notes', 'NOTES'],
  ['/status', 'STATUS'],
  ['/matrix', 'MATRIX'],
  ['/playground', 'PLAYGROUND'],
  ['/data', 'YOUR DATA'],
  ['/help', 'HELP'],
  ['/security', 'SECURITY'],
  ['/accessibility', 'ACCESSIBILITY'],
  ['/roadmap', 'ROADMAP'],
] as const

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [route, setRoute] = useState(() => (typeof window === 'undefined' ? { path: '/', hash: '' } : readLocation()))
  const [theme, setTheme] = useState(getSavedTheme)
  const [lowPerformance, setLowPerformance] = useState(() => localStorage.getItem('censorislabs-site-performance') === 'low')
  const [online, setOnline] = useState(() => navigator.onLine)
  const { lang, setLanguage, t } = useLanguage()

  useEffect(() => {
    const sync = () => setRoute(readLocation())
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    window.addEventListener(NAVIGATE_EVENT, sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
      window.removeEventListener(NAVIGATE_EVENT, sync)
    }
  }, [])
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    window.addEventListener('online', sync)
    window.addEventListener('offline', sync)
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync) }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.performance = lowPerformance ? 'low' : 'full'
    localStorage.setItem('censorislabs-site-theme', theme)
    localStorage.setItem('censorislabs-site-performance', lowPerformance ? 'low' : 'full')
  }, [theme, lowPerformance])

  const search = () => window.dispatchEvent(new Event('open-command-palette'))

  return (
    <header className="bp-nav">
      <div className="bp-nav__inner">
        <a className="bp-brand" href="/" aria-label={t('CensorisLabs home', 'CensorisLabs होम')}>
          <span className="bp-brand__mark">C</span>
          <span className="bp-brand__name">CENSORISLABS // LOCAL-FIRST SOFTWARE</span>
          <span className={online ? 'bp-status-pill' : 'bp-status-pill bp-status-pill--offline'}>{online ? `● ${t('SYSTEM: 100% LOCAL | LATENCY: 0.4ms', 'सिस्टम: 100% लोकल | लेटेंसी: 0.4ms')}` : `● ${t('OFFLINE · LOCAL SHELL', 'ऑफ़लाइन · लोकल शेल')}`}</span>
        </a>

        <nav className="bp-nav__tabs" aria-label={t('Primary', 'मुख्य')}>
          <a href="/#architecture" aria-current={route.hash === '#architecture' ? 'page' : undefined}>{t('ARCHITECTURE', 'आर्किटेक्चर')}</a>
          <a href="/#software" aria-current={route.hash === '#software' ? 'page' : undefined}>{t('SOFTWARE', 'सॉफ़्टवेयर')}</a>
          <a href="/#manifesto" aria-current={route.hash === '#manifesto' ? 'page' : undefined}>{t('MANIFESTO', 'घोषणापत्र')}</a>
          <a href="/#history" aria-current={route.hash === '#history' ? 'page' : undefined}>{t('HISTORY', 'इतिहास')}</a>
          <a href="/#what-if" aria-current={route.hash === '#what-if' ? 'page' : undefined}>{t('WHAT IF', 'क्या हो अगर')}</a>
          <a href="/#audit" aria-current={route.hash === '#audit' ? 'page' : undefined}>{t('AUDIT', 'ऑडिट')}</a>
          <a href="/#arcade" aria-current={route.hash === '#arcade' ? 'page' : undefined}>{t('ARCADE', 'आर्केड')}</a>
          <details className="bp-more">
            <summary>{t('MORE', 'और')}</summary>
            <div className="bp-more__panel">
              {MORE.map(([href, label]) => <a key={href} href={href}>{t(label)}</a>)}
            </div>
          </details>
        </nav>

        <div className="bp-nav__right">
          <button type="button" className="bp-btn bp-search-btn" onClick={search} aria-label={t('Search the site', 'साइट खोजें')} aria-keyshortcuts="Control+K Meta+K /">
            {t('SEARCH', 'खोजें')} <span aria-hidden="true">⌘K /</span>
          </button>
          <a className="bp-btn bp-btn--solid" href="https://github.com/censorislabs" target="_blank" rel="noreferrer noopener">
            GITHUB ↗
          </a>
          <details className="bp-appearance">
            <summary>{t('APPEARANCE', 'रूप')}</summary>
            <div className="bp-appearance__panel">
              <label>{t('Accent', 'रंग')}<select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label={t('Accent theme', 'रंग थीम')}><option value="lime">Lime</option><option value="mint">Mint</option><option value="teal">Teal</option><option value="sand">Sand</option></select></label>
              <label>{t('Language', 'भाषा')}<select value={lang} onChange={(e) => setLanguage(e.target.value as 'en' | 'hi')} aria-label={t('Language', 'भाषा')}><option value="en">English</option><option value="hi">हिंदी</option></select></label>
              <label><input type="checkbox" checked={lowPerformance} onChange={(e) => setLowPerformance(e.target.checked)} /> {t('Low-end mode', 'लो-एंड मोड')}</label>
            </div>
          </details>
          <button type="button" className="bp-menu" onClick={() => setOpen((v) => !v)} aria-label={open ? t('Close menu', 'मेन्यू बंद करें') : t('Menu', 'मेन्यू')} aria-expanded={open}>
            {open ? '✕' : '☰'}
          </button>
        </div>
      </div>
      {open && (
        <div className="bp-mobile">
          <button type="button" className="bp-mobile__search" onClick={() => { setOpen(false); search() }}>{t('SEARCH SITE', 'साइट खोजें')} ⌘K</button>
          <a href="/#architecture" onClick={() => setOpen(false)} aria-current={route.hash === '#architecture' ? 'page' : undefined}>{t('ARCHITECTURE', 'आर्किटेक्चर')}</a>
          <a href="/#software" onClick={() => setOpen(false)} aria-current={route.hash === '#software' ? 'page' : undefined}>{t('SOFTWARE', 'सॉफ़्टवेयर')}</a>
          <a href="/#manifesto" onClick={() => setOpen(false)} aria-current={route.hash === '#manifesto' ? 'page' : undefined}>{t('MANIFESTO', 'घोषणापत्र')}</a>
          <a href="/#history" onClick={() => setOpen(false)} aria-current={route.hash === '#history' ? 'page' : undefined}>{t('HISTORY', 'इतिहास')}</a>
          <a href="/#what-if" onClick={() => setOpen(false)} aria-current={route.hash === '#what-if' ? 'page' : undefined}>{t('WHAT IF', 'क्या हो अगर')}</a>
          <a href="/#audit" onClick={() => setOpen(false)} aria-current={route.hash === '#audit' ? 'page' : undefined}>{t('AUDIT', 'ऑडिट')}</a>
          <a href="/#arcade" onClick={() => setOpen(false)} aria-current={route.hash === '#arcade' ? 'page' : undefined}>{t('ARCADE', 'आर्केड')}</a>
          {MORE.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)}>{t(label)}</a>)}
          <a href="https://github.com/censorislabs" target="_blank" rel="noreferrer noopener">GITHUB ↗</a>
        </div>
      )}
    </header>
  )
}
