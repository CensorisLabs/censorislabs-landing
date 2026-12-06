import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { build } from 'vite'

const root = process.cwd()
const dist = join(root, 'dist')
const bundleDir = join(root, '.route-data')
const template = readFileSync(join(dist, 'index.html'), 'utf8')

await build({
  root,
  configFile: false,
  logLevel: 'error',
  build: {
    ssr: 'scripts/route-data-entry.ts',
    outDir: '.route-data',
    emptyOutDir: true,
    minify: false,
    rollupOptions: { output: { entryFileNames: 'route-data.mjs' } },
  },
})

let seo
try {
  seo = await import(pathToFileURL(join(bundleDir, 'route-data.mjs')).href)
} finally {
  rmSync(bundleDir, { recursive: true, force: true })
}

const { ALL_ROUTES, SITE_ORIGIN, pageForPath, structuredDataForPath } = seo

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function escapeXml(value) {
  return escapeHtml(value).replaceAll("'", '&apos;')
}

function replaceOnce(source, pattern, replacement) {
  return pattern.test(source) ? source.replace(pattern, replacement) : source
}

function renderPage(path, { status = 200 } = {}) {
  const page = status === 404 ? pageForPath('/404-not-found') : pageForPath(path)
  const includeCanonical = status !== 404
  const canonical = `${SITE_ORIGIN}${page.path}`
  const title = escapeHtml(page.documentTitle)
  const description = escapeHtml(page.description)
  const robot = page.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'
  const jsonLd = JSON.stringify(structuredDataForPath(page.path, SITE_ORIGIN)).replaceAll('</script', '<\\/script')

  let html = template
    .replace(/<link rel="canonical"[^>]*>\s*/g, '')
    .replace(/<script type="application\/ld\+json" id="site-jsonld">[\s\S]*?<\/script>\s*/g, '')
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${title}</title>`)
  html = replaceOnce(html, /<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${description}" />`)
  html = replaceOnce(html, /<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="${robot}" />`)
  html = replaceOnce(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`)
  html = replaceOnce(html, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${description}" />`)
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonical}" />`)
  html = replaceOnce(html, /<meta property="og:type" content="[^"]*" \/>/, `<meta property="og:type" content="${page.ogType}" />`)

  const headExtras = [
    ...(includeCanonical ? [`<link rel="canonical" href="${canonical}" />`] : []),
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    ...(includeCanonical ? [`<script type="application/ld+json" id="site-jsonld">${jsonLd}</script>`] : []),
  ].join('\n    ')
  html = html.replace('</head>', `    ${headExtras}\n  </head>`)
  return html
}

rmSync(join(dist, 'route-pages'), { recursive: true, force: true })
mkdirSync(join(dist, 'route-pages'), { recursive: true })

for (const route of ALL_ROUTES) {
  const relative = route === '/' ? 'home' : route.replace(/^\//, '')
  const target = join(dist, 'route-pages', `${relative}.html`)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, renderPage(route), 'utf8')
}

writeFileSync(join(dist, 'route-pages', '404.html'), renderPage('/404-not-found', { status: 404 }), 'utf8')
writeFileSync(join(dist, '404.html'), renderPage('/404-not-found', { status: 404 }), 'utf8')

writeFileSync(join(dist, 'routes.json'), `${JSON.stringify(ALL_ROUTES.sort(), null, 2)}\n`, 'utf8')

const priorityFor = route => {
  if (route === '/') return '1.0'
  if (route === '/apps' || route === '/notes' || route === '/status') return '0.8'
  if (route.startsWith('/apps/')) return '0.7'
  if (route.startsWith('/notes/')) return '0.6'
  if (route.startsWith('/compare/')) return '0.5'
  return '0.6'
}
const frequencyFor = route => route.startsWith('/notes') ? 'weekly' : 'monthly'
const today = new Date().toISOString().slice(0, 10)
const urls = ALL_ROUTES.map(route => `  <url><loc>${escapeXml(`${SITE_ORIGIN}${route}`)}</loc><lastmod>${today}</lastmod><changefreq>${frequencyFor(route)}</changefreq><priority>${priorityFor(route)}</priority></url>`).join('\n')
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, 'utf8')

console.log(`Generated ${ALL_ROUTES.length} route pages, sitemap.xml, routes.json and 404.html`)
