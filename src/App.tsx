import { lazy, Suspense, useEffect, useRef, useState } from 'react'

import { LegalDialog, type LegalDocId } from './components/Legal'
import AccessibilityPage from './components/AccessibilityPage'
import Arcade from './components/Arcade'
import Blueprint from './components/Blueprint'
import CommandPalette from './components/CommandPalette'
import Compare from './components/Compare'
import Ecosystem from './components/Ecosystem'
import Eras from './components/Eras'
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
import { NAVIGATE_EVENT, navigateTo, readLocation } from './lib/router'
import { applySeo, isKnownRoute } from './lib/seo'
const Apps = lazy(() => import('./components/Apps'))
const Help = lazy(() => import('./components/Help'))
const LocalData = lazy(() => import('./components/LocalData'))
const Play = lazy(() => import('./components/Play'))

export default function App() {
  const { t } = useLanguage()
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [route, setRoute] = useState(readLocation)
  const mainRef = useRef<HTMLElement>(null)
  const previousRoute = useRef(`${route.path}${route.search}`)

  useEffect(() => {
    const syncRoute = () => setRoute(readLocation())
    window.addEventListener('popstate', syncRoute)
    window.addEventListener(NAVIGATE_EVENT, syncRoute)
    window.addEventListener('hashchange', syncRoute)
    return () => {
      window.removeEventListener('popstate', syncRoute)
      window.removeEventListener(NAVIGATE_EVENT, syncRoute)
      window.removeEventListener('hashchange', syncRoute)
    }
  }, [])

  useEffect(() => {
    const key = `${route.path}${route.search}`
    if (previousRoute.current === key) return
    previousRoute.current = key
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
    mainRef.current?.focus({ preventScroll: true })
  }, [route.path, route.search])

  useEffect(() => {
    if (!route.hash || route.hash === '#top') return
    const target = document.getElementById(decodeURIComponent(route.hash.slice(1)))
    target?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior })
  }, [route.hash, route.path])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a') : null
      if (!anchor || anchor.target || anchor.hasAttribute('download')) return
      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (/\.[a-z0-9]+$/i.test(url.pathname)) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        if (!url.hash) event.preventDefault()
        return
      }
      event.preventDefault()
      navigateTo(`${url.pathname}${url.search}${url.hash}`)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  useEffect(() => {
    applySeo(route.path)
  }, [route.path])

  const routePath = route.path
  const segment = routePath.split('/')[2]
  const isAppPage = routePath === '/apps' || routePath.startsWith('/apps/')
  const isCompare = routePath.startsWith('/compare')
  const isNotes = routePath.startsWith('/notes')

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
        {!isKnownRoute(routePath) ? (
          <NotFound route={`${route.path}${route.search}`} />
        ) : isAppPage ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Apps appId={segment} />
          </Suspense>
        ) : isCompare ? (
          <Compare slug={segment} />
        ) : isNotes ? (
          <FieldNotes slug={segment} />
        ) : routePath === '/status' ? (
          <ReleaseStatus />
        ) : routePath === '/matrix' ? (
          <InstallMatrix />
        ) : routePath === '/playground' ? (
          <DataPlayground />
        ) : routePath === '/data' ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <LocalData />
          </Suspense>
        ) : routePath === '/help' ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Help />
          </Suspense>
        ) : routePath === '/security' ? (
          <Security />
        ) : routePath === '/accessibility' ? (
          <AccessibilityPage />
        ) : routePath === '/roadmap' ? (
          <Roadmap />
        ) : routePath === '/eras' ? (
          <Eras />
        ) : routePath === '/play' ? (
          <Suspense fallback={<div className="hero-loading" aria-hidden="true" />}>
            <Play />
          </Suspense>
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
