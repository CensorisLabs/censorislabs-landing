import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Fonts are self-hosted in /public/fonts and declared in index.css.
// No Google Fonts CDN request, no third-party IP logging.

import './index.css'
import './blueprint.css'

import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'

const savedSiteTheme = localStorage.getItem('censorislabs-site-theme')
const themeMap: Record<string, string> = { imperial: 'lime', obsidian: 'lime', ocean: 'teal', violet: 'mint', amethyst: 'mint', ember: 'sand' }
document.documentElement.dataset.theme = (savedSiteTheme && themeMap[savedSiteTheme]) || (['lime', 'mint', 'teal', 'sand'].includes(savedSiteTheme || '') ? savedSiteTheme! : 'lime')
document.documentElement.dataset.performance = localStorage.getItem('censorislabs-site-performance') === 'low' ? 'low' : 'full'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // The site works normally without the offline shell.
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
