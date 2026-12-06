import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Fonts are self-hosted in /public/fonts and declared in index.css.
// No Google Fonts CDN request, no third-party IP logging.

import './index.css'
import './blueprint.css'

import App from './App.tsx'
import ErrorBoundary from './components/ErrorBoundary.tsx'
import { migrateLegacyHash, navigateTo } from './lib/router.ts'

try {
  sessionStorage.removeItem('censorislabs-releases-cache-v1')
} catch {
  // Blocked session storage has nothing to migrate.
}

migrateLegacyHash()

const savedSiteTheme = localStorage.getItem('censorislabs-site-theme')
const themeMap: Record<string, string> = { imperial: 'lime', obsidian: 'lime', ocean: 'teal', violet: 'mint', amethyst: 'mint', ember: 'sand' }
document.documentElement.dataset.theme = (savedSiteTheme && themeMap[savedSiteTheme]) || (['lime', 'mint', 'teal', 'sand'].includes(savedSiteTheme || '') ? savedSiteTheme! : 'lime')
document.documentElement.dataset.performance = localStorage.getItem('censorislabs-site-performance') === 'low' ? 'low' : 'full'

type LaunchParams = { files?: { getFile: () => Promise<File> }[] }
type LaunchWindow = Window & { launchQueue?: { setConsumer: (consumer: (params: LaunchParams) => void) => void } }

const launchWindow = window as LaunchWindow
if (launchWindow.launchQueue) {
  launchWindow.launchQueue.setConsumer(async params => {
    const handle = params.files?.[0]
    if (!handle) return
    try {
      const file = await handle.getFile()
      if (!file.name.toLowerCase().endsWith('.json')) return
      sessionStorage.setItem('censorislabs-file-handoff', JSON.stringify({ name: file.name, text: await file.text() }))
      navigateTo('/playground')
    } catch {
      // A failed file handoff leaves normal navigation untouched.
    }
  })
}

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
