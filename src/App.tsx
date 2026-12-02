import { lazy, Suspense, useEffect, useState } from 'react'

import { LegalDialog, type LegalDocId } from './components/Legal'
import Blueprint from './components/Blueprint'
const Apps = lazy(() => import('./components/Apps'))
import Ecosystem from './components/Ecosystem'
import Footer from './components/Footer'
import LatencySimulator from './components/LatencySimulator'
import { LegalSection } from './components/Legal'
import Manifesto from './components/Manifesto'
import Nav from './components/Nav'
import SoftwareBay from './components/SoftwareBay'
import Sovereignty from './components/Sovereignty'
import TechnicalLedger from './components/TechnicalLedger'

export default function App() {
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [route, setRoute] = useState(() => window.location.hash)

  useEffect(() => {
    const syncRoute = () => { setRoute(window.location.hash); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    const pageTitle = route.startsWith('#/apps/') ? 'App details' : route === '#/apps' ? 'Apps' : null
    document.title = pageTitle ? `${pageTitle} · CensorisLabs` : 'CensorisLabs — Local-First Software'
  }, [route])

  const isAppPage = route === '#/apps' || route.startsWith('#/apps/')

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <Nav />

      <main id="main">
        {isAppPage ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Apps appId={route.split('/')[2]} />
          </Suspense>
        ) : (
          <>
            <Blueprint />
            <LatencySimulator />
            <Ecosystem />
            <SoftwareBay />
            <Manifesto />
            <section className="section bp-vibe-section" aria-labelledby="vibe-coded-slop-title">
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
