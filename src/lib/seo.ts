import { COMPARISONS } from '../data/comparisons'
import { NOTES } from '../data/notes'
import { PRODUCTS } from '../data/products'

type Page = { title: string; description: string }

const PAGES: Record<string, Page> = {
  '#/apps': { title: 'Apps', description: 'Free, local-first apps for money, health, reading, hardware, news and everyday work. No accounts, no subscriptions.' },
  '#/compare': { title: 'Comparisons', description: 'Honest cloud versus local-first comparisons, including where cloud apps genuinely win.' },
  '#/notes': { title: 'Field notes', description: 'Build notes and release decisions from CensorisLabs.' },
  '#/status': { title: 'Release status', description: 'Live release status for CensorisLabs installers, including versions, assets and build dates.' },
  '#/matrix': { title: 'Install matrix', description: 'Asset verification and real-device install test status for CensorisLabs apps.' },
  '#/security': { title: 'Security & threat model', description: 'What the CensorisLabs site and apps store, what the network can see, and how to verify it.' },
  '#/accessibility': { title: 'Accessibility', description: 'CensorisLabs accessibility statement, known gaps and keyboard shortcuts.' },
  '#/roadmap': { title: 'Roadmap', description: 'Vote locally on what CensorisLabs should build next.' },
  '#/playground': { title: 'Data playground', description: 'Export and import a local JSON file. No account and no server-side copy.' },
  '#/data': { title: 'Your browser data', description: 'See every key this site stores in your browser, export it, or clear it. No cookies and no server copy.' },
  '#/help': { title: 'Help and troubleshooting', description: 'Install warnings, checksum mismatches, failed downloads, backups and local data answers.' },
}

const NOT_FOUND: Page = {
  title: 'Page not found',
  description: 'No page matches that address. Browse the app suite, field notes or release status.',
}

const DEFAULT: Page = {
  title: 'CensorisLabs — Free Local-First Software',
  description: 'Twelve free, account-free local-first apps for money, health, reading, hardware, news and everyday work. Windows and Android installers, verifiable checksums, no telemetry.',
}

export function applySeo(route: string) {
  const base = route.split('/').slice(0, 2).join('/')
  const note = route.startsWith('#/notes/') ? NOTES.find(item => item.slug === route.split('/')[2]) : undefined
  const comparison = route.startsWith('#/compare/') ? COMPARISONS.find(item => item.slug === route.split('/')[2]) : undefined
  const app = route.startsWith('#/apps/') ? PRODUCTS.find(item => item.id === route.split('/')[2]) : undefined
  const page = note
    ? { title: note.title, description: note.summary }
    : comparison
      ? { title: comparison.title, description: comparison.lede }
      : app
        ? { title: app.name, description: app.description }
        : route.startsWith('#/apps/')
          ? { title: 'App details', description: 'Free local-first app details, versions, checksums and downloads from CensorisLabs.' }
          : PAGES[base] ?? (route.startsWith('#/') ? NOT_FOUND : DEFAULT)
  const url = `${window.location.origin}${window.location.pathname}${route || ''}`
  document.title = page.title === DEFAULT.title ? page.title : `${page.title} · CensorisLabs`

  const setMeta = (selector: string, attribute: 'name' | 'property', key: string, content: string) => {
    let meta = document.head.querySelector(selector) as HTMLMetaElement | null
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute(attribute, key)
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', content)
  }

  setMeta('meta[name="description"]', 'name', 'description', page.description)
  setMeta('meta[property="og:type"]', 'property', 'og:type', note || comparison ? 'article' : 'website')
  setMeta('meta[property="og:title"]', 'property', 'og:title', document.title)
  setMeta('meta[property="og:description"]', 'property', 'og:description', page.description)
  setMeta('meta[property="og:url"]', 'property', 'og:url', url)
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', document.title)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', page.description)

  let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = url
  applyStructuredData(route)
}

function applyStructuredData(route: string) {
  const origin = window.location.origin
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: 'CensorisLabs',
      url: origin,
      logo: `${origin}/icon.svg`,
      sameAs: ['https://github.com/censorislabs'],
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: 'CensorisLabs',
      url: origin,
      publisher: { '@id': `${origin}/#organization` },
    },
  ]

  if (route.startsWith('#/notes/')) {
    const note = NOTES.find(item => item.slug === route.split('/')[2])
    if (note) {
      graph.push({
        '@type': 'Article',
        headline: note.title,
        description: note.summary,
        datePublished: note.date,
        dateModified: note.date,
        inLanguage: document.documentElement.lang || 'en',
        image: `${origin}/og.png`,
        author: { '@type': 'Organization', name: 'CensorisLabs', '@id': `${origin}/#organization` },
        publisher: { '@id': `${origin}/#organization` },
        mainEntityOfPage: `${origin}${window.location.pathname}#/notes/${note.slug}`,
      })
    }
  }

  if (route.startsWith('#/apps/')) {
    const product = PRODUCTS.find(item => item.id === route.split('/')[2])
    if (product) {
      graph.push({
        '@type': 'SoftwareApplication',
        name: product.name,
        description: product.description,
        applicationCategory: product.kind,
        operatingSystem: product.id === 'reading-tracker' ? 'Web, Android' : 'Windows, Android, Web',
        url: `${origin}${window.location.pathname}#/apps/${product.id}`,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        isAccessibleForFree: true,
        publisher: { '@id': `${origin}/#organization` },
      })
    }
  }

  let script = document.getElementById('site-jsonld') as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = 'site-jsonld'
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
}
