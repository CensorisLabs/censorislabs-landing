import { lazy, Suspense, useEffect, useRef, useState } from 'react'

import { LegalDialog, type LegalDocId } from './components/Legal'
import AccessibilityPage from './components/AccessibilityPage'
import Arcade from './components/Arcade'
import Blueprint from './components/Blueprint'
import CommandPalette from './components/CommandPalette'
import Compare from './components/Compare'
import Ecosystem from './components/Ecosystem'
import FieldNotes from './components/FieldNotes'
import Footer from './components/Footer'
import DataPlayground from './components/DataPlayground'
import InstallMatrix from './components/InstallMatrix'
import LatencySimulator from './components/LatencySimulator'
import { LegalSection } from './components/Legal'
import LocalHistory from './components/LocalHistory'
import Manifesto from './components/Manifesto'
import Nav from './components/Nav'
import NotFound from './components/NotFound'
import ReleaseStatus from './components/ReleaseStatus'
import Roadmap from './components/Roadmap'
import Security from './components/Security'
import SoftwareBay from './components/SoftwareBay'
import Sovereignty from './components/Sovereignty'
import StackAudit from './components/StackAudit'
import TechnicalLedger from './components/TechnicalLedger'
import UpdatePrompt from './components/UpdatePrompt'
import WhatIf from './components/WhatIf'
import { useLanguage } from './i18n'
import { applySeo } from './lib/seo'
const Apps = lazy(() => import('./components/Apps'))
const Help = lazy(() => import('./components/Help'))
const LocalData = lazy(() => import('./components/LocalData'))

export default function App() {
  const { t } = useLanguage()
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [route, setRoute] = useState(() => window.location.hash)
  const mainRef = useRef<HTMLElement>(null)
  const previousRoute = useRef(route)

  useEffect(() => {
    const syncRoute = () => setRoute(window.location.hash)
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  useEffect(() => {
    if (previousRoute.current === route) return
    previousRoute.current = route
    if (route.startsWith('#/')) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
      mainRef.current?.focus({ preventScroll: true })
      return
    }
    if (!route || route === '#top') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    const target = document.getElementById(decodeURIComponent(route.slice(1)))
    target?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })
  }, [route])

  const routePath = route.split('?')[0]

  useEffect(() => {
    applySeo(routePath)
  }, [routePath])

  const segment = routePath.split('/')[2]
  const isAppPage = routePath === '#/apps' || routePath.startsWith('#/apps/')
  const isCompare = routePath.startsWith('#/compare')
  const isNotes = routePath.startsWith('#/notes')

  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={event => {
          event.preventDefault()
          mainRef.current?.focus({ preventScroll: true })
          mainRef.current?.scrollIntoView({ block: 'start' })
        }}
      >
        {t('Skip to content', 'मुख्य सामग्री पर जाएँ')}
      </a>
      <Nav />
      <CommandPalette />
      <UpdatePrompt />

      <main id="main" ref={mainRef} tabIndex={-1}>
        {isAppPage ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Apps appId={segment} />
          </Suspense>
        ) : isCompare ? (
          <Compare slug={segment} />
        ) : isNotes ? (
          <FieldNotes slug={segment} />
        ) : routePath === '#/status' ? (
          <ReleaseStatus />
        ) : routePath === '#/matrix' ? (
          <InstallMatrix />
        ) : routePath === '#/playground' ? (
          <DataPlayground />
        ) : routePath === '#/data' ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <LocalData />
          </Suspense>
        ) : routePath === '#/help' ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Help />
          </Suspense>
        ) : routePath === '#/security' ? (
          <Security />
        ) : routePath === '#/accessibility' ? (
          <AccessibilityPage />
        ) : routePath === '#/roadmap' ? (
          <Roadmap />
        ) : routePath.startsWith('#/') ? (
          <NotFound route={route} />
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
