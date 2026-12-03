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
}

const DEFAULT: Page = {
  title: 'CensorisLabs — Local-First Software',
  description: 'Free, account-free, local-first software for money, health, reading and everyday work. Works offline. Your data stays on your device.',
}

export function applySeo(route: string) {
  const base = route.split('/').slice(0, 2).join('/')
  const page = route.startsWith('#/apps/')
    ? { title: 'App details', description: 'Free local-first app details, versions, checksums and downloads from CensorisLabs.' }
    : PAGES[base] ?? DEFAULT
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
}
