import { lazy, Suspense, useEffect, useState } from 'react'

import { LegalDialog, type LegalDocId } from './components/Legal'
import AccessibilityPage from './components/AccessibilityPage'
import Arcade from './components/Arcade'
import Blueprint from './components/Blueprint'
import CommandPalette from './components/CommandPalette'
import Compare from './components/Compare'
import Ecosystem from './components/Ecosystem'
import FieldNotes from './components/FieldNotes'
import Footer from './components/Footer'
import LatencySimulator from './components/LatencySimulator'
import { LegalSection } from './components/Legal'
import LocalHistory from './components/LocalHistory'
import Manifesto from './components/Manifesto'
import Nav from './components/Nav'
import ReleaseStatus from './components/ReleaseStatus'
import Roadmap from './components/Roadmap'
import Security from './components/Security'
import SoftwareBay from './components/SoftwareBay'
import Sovereignty from './components/Sovereignty'
import StackAudit from './components/StackAudit'
import TechnicalLedger from './components/TechnicalLedger'
import WhatIf from './components/WhatIf'
const Apps = lazy(() => import('./components/Apps'))

const TITLES: Record<string, string> = {
  '#/apps': 'Apps',
  '#/compare': 'Comparisons',
  '#/notes': 'Field notes',
  '#/status': 'Release status',
  '#/security': 'Security & threat model',
  '#/accessibility': 'Accessibility',
  '#/roadmap': 'Roadmap',
}

export default function App() {
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [route, setRoute] = useState(() => window.location.hash)

  useEffect(() => {
    const syncRoute = () => { setRoute(window.location.hash); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    const base = route.split('/').slice(0, 2).join('/')
    const pageTitle = route.startsWith('#/apps/') ? 'App details' : TITLES[base]
    document.title = pageTitle ? `${pageTitle} · CensorisLabs` : 'CensorisLabs — Local-First Software'
  }, [route])

  const segment = route.split('/')[2]
  const isAppPage = route === '#/apps' || route.startsWith('#/apps/')
  const isCompare = route.startsWith('#/compare')
  const isNotes = route.startsWith('#/notes')

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav />
      <CommandPalette />

      <main id="main">
        {isAppPage ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Apps appId={segment} />
          </Suspense>
        ) : isCompare ? (
          <Compare slug={segment} />
        ) : isNotes ? (
          <FieldNotes slug={segment} />
        ) : route === '#/status' ? (
          <ReleaseStatus />
        ) : route === '#/security' ? (
          <Security />
        ) : route === '#/accessibility' ? (
          <AccessibilityPage />
        ) : route === '#/roadmap' ? (
          <Roadmap />
        ) : (
          <>
            <Blueprint />
            <LatencySimulator />
            <section className="section bp-vibe-section" id="vibe" aria-labelledby="vibe-coded-slop-title">
              <div className="container">
                <div className="bp-vibe">
                  <div className="bp-vibe__head">
                    <span className="bp-vibe__badge">VIBE CODED SLOP</span>
                    <span className="bp-vibe__status">● INTENTIONALLY IMPERFECT</span>
                  </div>
                  <h3 id="vibe-coded-slop-title">Built fast. Kept honest. Shipped because it felt right.</h3>
                  <p>
                    A small, intentionally imperfect corner of the site — no polish pass, no roadmap,
                    just a vibe. If something here looks a little off, that is the feature, not the bug.
                  </p>
                  <div className="bp-vibe__terminal">
                    <span>$ ship --no-polish --feel-right</span>
                    <span className="bp-vibe__cursor">_</span>
                  </div>
                </div>
              </div>
            </section>
            <Ecosystem />
            <SoftwareBay />
            <Manifesto />
            <LocalHistory />
            <WhatIf />
            <StackAudit />
            <Arcade />
            <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
              <Apps />
            </Suspense>
            <TechnicalLedger />
            <Sovereignty />
            <LegalSection onOpen={setLegalDoc} />
          </>
        )}
      </main>

      <Footer onOpenLegal={setLegalDoc} />
      <LegalDialog doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </>
  )
}
