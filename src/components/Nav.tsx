import { useEffect, useState } from 'react'

function getSavedTheme() {
  const saved = localStorage.getItem('censorislabs-site-theme')
  if (saved === 'imperial' || saved === 'obsidian') return 'lime'
  if (saved === 'ocean') return 'teal'
  if (saved === 'violet' || saved === 'amethyst') return 'mint'
  if (saved === 'ember') return 'sand'
  return ['lime', 'mint', 'teal', 'sand'].includes(saved || '') ? saved! : 'lime'
}

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [route, setRoute] = useState(() => (typeof window === 'undefined' ? '' : window.location.hash))
  const [theme, setTheme] = useState(getSavedTheme)
  const [lowPerformance, setLowPerformance] = useState(() => localStorage.getItem('censorislabs-site-performance') === 'low')

  useEffect(() => {
    const sync = () => setRoute(window.location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.performance = lowPerformance ? 'low' : 'full'
    localStorage.setItem('censorislabs-site-theme', theme)
    localStorage.setItem('censorislabs-site-performance', lowPerformance ? 'low' : 'full')
  }, [theme, lowPerformance])

  return (
    <header className="bp-nav">
      <div className="bp-nav__inner">
        <a className="bp-brand" href="#top" aria-label="CensorisLabs home">
          <span className="bp-brand__mark">C</span>
          <span className="bp-brand__name">CENSORISLABS // LOCAL-FIRST SOFTWARE</span>
          <span className="bp-status-pill">● SYSTEM: 100% LOCAL | LATENCY: 0.4ms</span>
        </a>

        <nav className="bp-nav__tabs" aria-label="Primary">
          <a href="#architecture" aria-current={route === '#architecture' ? 'page' : undefined}>ARCHITECTURE</a>
          <a href="#software" aria-current={route === '#software' ? 'page' : undefined}>SOFTWARE</a>
          <a href="#manifesto" aria-current={route === '#manifesto' ? 'page' : undefined}>MANIFESTO</a>
        </nav>

        <div className="bp-nav__right">
          <a className="bp-btn bp-btn--solid" href="https://github.com/censorislabs" target="_blank" rel="noreferrer noopener">
            GITHUB ↗
          </a>
          <details className="bp-appearance">
            <summary>APPEARANCE</summary>
            <div className="bp-appearance__panel">
              <label>Accent<select value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Accent theme"><option value="lime">Lime</option><option value="mint">Mint</option><option value="teal">Teal</option><option value="sand">Sand</option></select></label>
              <label><input type="checkbox" checked={lowPerformance} onChange={(e) => setLowPerformance(e.target.checked)} /> Low-end mode</label>
            </div>
          </details>
          <button type="button" className="bp-menu" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
            {open ? '✕' : '☰'}
          </button>
        </div>
      </div>
      {open && (
        <div className="bp-mobile">
          <a href="#architecture" onClick={() => setOpen(false)} aria-current={route === '#architecture' ? 'page' : undefined}>ARCHITECTURE</a>
          <a href="#software" onClick={() => setOpen(false)} aria-current={route === '#software' ? 'page' : undefined}>SOFTWARE</a>
          <a href="#manifesto" onClick={() => setOpen(false)} aria-current={route === '#manifesto' ? 'page' : undefined}>MANIFESTO</a>
          <a href="https://github.com/censorislabs" target="_blank" rel="noreferrer noopener">GITHUB ↗</a>
        </div>
      )}
    </header>
  )
}
