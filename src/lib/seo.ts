import { COMPARISONS } from '../data/comparisons'
import { NOTES } from '../data/notes'
import { PRODUCTS } from '../data/products'

export const SITE_ORIGIN = 'https://www.censorislabs.online'
const SITE_NAME = 'CensorisLabs'

type Page = { title: string; description: string }

const PAGES: Record<string, Page> = {
  '/apps': { title: 'Apps', description: 'Free, local-first apps for money, health, home, hardware, faith, reading, news, films, social and games. No accounts, no subscriptions.' },
  '/compare': { title: 'Comparisons', description: 'Honest cloud versus local-first comparisons, including where cloud apps genuinely win.' },
  '/notes': { title: 'Field notes', description: 'Build notes and release decisions from CensorisLabs.' },
  '/status': { title: 'Release status', description: 'Live release status for CensorisLabs installers, including versions, assets and build dates.' },
  '/matrix': { title: 'Install matrix', description: 'Asset verification and real-device install test status for CensorisLabs apps.' },
  '/security': { title: 'Security & threat model', description: 'What the CensorisLabs site and apps store, what the network can see, and how to verify it.' },
  '/accessibility': { title: 'Accessibility', description: 'CensorisLabs accessibility statement, known gaps and keyboard shortcuts.' },
  '/roadmap': { title: 'Roadmap', description: 'Vote locally on what CensorisLabs should build next.' },
  '/eras': { title: 'Eras on screen', description: 'Pick a historical era and see films and shows set in it, from the ancient world to invented futures.' },
  '/play': { title: 'Play', description: 'Play two free browser games: the local Snake arena with eight bots and a live leaderboard, and Dark Souls: Fading Ember, a fan-made 3D souls-like action RPG. No account, no network play.' },
  '/playground': { title: 'Data playground', description: 'Export and import a local JSON file. No account and no server-side copy.' },
  '/data': { title: 'Your browser data', description: 'See every key this site stores in your browser, export it, or clear it. No cookies and no server copy.' },
  '/help': { title: 'Help and troubleshooting', description: 'Install warnings, checksum mismatches, failed downloads, backups and local data answers.' },
}

const NOT_FOUND: Page = {
  title: 'Page not found',
  description: 'No page matches that address. Browse the app suite, field notes or release status.',
}

const DEFAULT: Page = {
  title: 'CensorisLabs — Free Local-First Software',
  description: 'Twelve free, account-free local-first apps for money, health, home, hardware, faith, reading, news, films, social and games. Windows and Android installers, verifiable checksums, no telemetry.',
}

export type ResolvedPage = Page & {
  path: string
  documentTitle: string
  noindex: boolean
  ogType: 'website' | 'article'
}

export const STATIC_ROUTES = ['/', ...Object.keys(PAGES)]

export const DETAIL_ROUTES = [
  ...PRODUCTS.map(product => `/apps/${product.id}`),
  ...NOTES.map(note => `/notes/${note.slug}`),
  ...COMPARISONS.map(item => `/compare/${item.slug}`),
]

export const ALL_ROUTES = [...STATIC_ROUTES, ...DETAIL_ROUTES]

export function isKnownRoute(path: string) {
  return ALL_ROUTES.includes(normalizePath(path))
}

export function normalizePath(path: string) {
  if (!path || path === '/index.html') return '/'
  const clean = path.split('?')[0].split('#')[0].replace(/\/+$/, '')
  return clean || '/'
}

export function pageForPath(path: string): ResolvedPage {
  const clean = normalizePath(path)
  const parts = clean.split('/').filter(Boolean)
  const note = clean.startsWith('/notes/') ? NOTES.find(item => item.slug === parts[1]) : undefined
  const comparison = clean.startsWith('/compare/') ? COMPARISONS.find(item => item.slug === parts[1]) : undefined
  const app = clean.startsWith('/apps/') ? PRODUCTS.find(item => item.id === parts[1]) : undefined

  const page = note
    ? { title: note.title, description: note.summary }
    : comparison
      ? { title: comparison.title, description: comparison.lede }
      : app
        ? { title: app.name, description: app.description }
        : clean === '/'
          ? DEFAULT
          : PAGES[clean] ?? NOT_FOUND

  const notFound = page === NOT_FOUND
  const documentTitle = clean === '/' ? DEFAULT.title : `${page.title} · ${SITE_NAME}`
  return {
    ...page,
    path: clean,
    documentTitle,
    noindex: notFound,
    ogType: note || comparison ? 'article' : 'website',
  }
}

export function canonicalUrl(path: string) {
  return `${SITE_ORIGIN}${normalizePath(path)}`
}

export function structuredDataForPath(path: string, origin: string) {
  const clean = normalizePath(path)
  const page = pageForPath(clean)
  const pageUrl = `${origin}${clean}`
  const parts = clean.split('/').filter(Boolean)

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: SITE_NAME,
      url: origin,
      logo: `${origin}/icon.svg`,
      sameAs: ['https://github.com/censorislabs'],
    },
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: SITE_NAME,
      url: origin,
      inLanguage: 'en',
      publisher: { '@id': `${origin}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: page.documentTitle,
      description: page.description,
      isPartOf: { '@id': `${origin}/#website` },
      inLanguage: 'en',
      ...(page.noindex ? { isAccessibleForFree: true } : {}),
    },
  ]

  if (clean !== '/') {
    const trail = [
      { name: 'Home', path: '/' },
      ...(parts[0] === 'apps' ? [{ name: 'Apps', path: '/apps' }] : []),
      ...(parts[0] === 'notes' ? [{ name: 'Field notes', path: '/notes' }] : []),
      ...(parts[0] === 'compare' ? [{ name: 'Comparisons', path: '/compare' }] : []),
      ...(parts.length > 1 ? [{ name: page.title, path: clean }] : []),
    ]
    if (trail.length > 1) {
      graph.push({
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: trail.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          item: `${origin}${item.path}`,
        })),
      })
    }
  }

  if (clean.startsWith('/notes/')) {
    const note = NOTES.find(item => item.slug === parts[1])
    if (note) {
      graph.push({
        '@type': 'Article',
        headline: note.title,
        description: note.summary,
        datePublished: note.date,
        dateModified: note.date,
        inLanguage: 'en',
        image: `${origin}/og.png`,
        author: { '@type': 'Organization', name: SITE_NAME, '@id': `${origin}/#organization` },
        publisher: { '@id': `${origin}/#organization` },
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${pageUrl}#webpage` },
      })
    }
  }

  if (clean.startsWith('/apps/')) {
    const product = PRODUCTS.find(item => item.id === parts[1])
    if (product) {
      graph.push({
        '@type': 'SoftwareApplication',
        name: product.name,
        description: product.description,
        applicationCategory: product.kind,
        operatingSystem: product.id === 'reading-tracker' ? 'Web, Android' : 'Windows, Android, Web',
        url: pageUrl,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        isAccessibleForFree: true,
        publisher: { '@id': `${origin}/#organization` },
      })
    }
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}

export function applySeo(path: string) {
  const page = pageForPath(path)
  const url = canonicalUrl(page.path)
  document.title = page.documentTitle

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
  setMeta('meta[name="robots"]', 'name', 'robots', page.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large')
  setMeta('meta[property="og:type"]', 'property', 'og:type', page.ogType)
  setMeta('meta[property="og:title"]', 'property', 'og:title', page.documentTitle)
  setMeta('meta[property="og:description"]', 'property', 'og:description', page.description)
  setMeta('meta[property="og:url"]', 'property', 'og:url', url)
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', page.documentTitle)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', page.description)

  let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
  if (page.noindex) {
    canonical?.remove()
    document.getElementById('site-jsonld')?.remove()
    return
  }
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = url
  applyStructuredData(page.path)
}

function applyStructuredData(path: string) {
  let script = document.getElementById('site-jsonld') as HTMLScriptElement | null
  if (!script) {
    script = document.createElement('script')
    script.id = 'site-jsonld'
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(structuredDataForPath(path, window.location.origin))
}
