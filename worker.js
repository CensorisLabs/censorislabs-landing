const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self' https://api.github.com",
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' mailto:",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join('; '),
}

function secure(response) {
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

let routeSet

async function knownRoutes(env, url) {
  if (routeSet) return routeSet
  try {
    const response = await env.ASSETS.fetch(new Request(new URL('/routes.json', url)))
    if (!response.ok) return null
    const list = await response.json()
    if (!Array.isArray(list)) return null
    routeSet = new Set(list)
    return routeSet
  } catch {
    return null
  }
}

function notFoundHeaders() {
  return {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  }
}

async function notFound(env, url) {
  try {
    const response = await env.ASSETS.fetch(new Request(new URL('/404.html', url)))
    if (response.ok) {
      return new Response(response.body, { status: 404, headers: notFoundHeaders() })
    }
  } catch {
    // Fall through to the plain 404 below.
  }
  return new Response('<!doctype html><title>Page not found · CensorisLabs</title><h1>404</h1><p>No page matches that address.</p>', { status: 404, headers: notFoundHeaders() })
}

function fallbackFeed() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>CensorisLabs releases</title>
    <link>https://www.censorislabs.online/status</link>
    <description>Browse the release status page for the current installers.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  </channel>
</rss>
`
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/.well-known/security.txt') {
      const asset = new URL('/security.txt', url)
      return secure(await env.ASSETS.fetch(new Request(asset, request)))
    }
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      const target = new URL(url)
      target.pathname = url.pathname.replace(/\/+$/, '')
      return secure(Response.redirect(target.toString(), 301))
    }
    if (url.pathname === '/releases.xml') {
      const response = await env.ASSETS.fetch(request)
      if (response.status !== 404) {
        const headers = new Headers(response.headers)
        headers.set('Content-Type', 'application/rss+xml; charset=utf-8')
        return secure(new Response(response.body, { status: response.status, statusText: response.statusText, headers }))
      }
      return secure(new Response(fallbackFeed(), {
        headers: {
          'Content-Type': 'application/rss+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=60',
        },
      }))
    }
    const routes = await knownRoutes(env, url)
    if (routes?.has(url.pathname)) {
      const assetPath = url.pathname === '/' ? '/__routes/home.html' : `/__routes${url.pathname}.html`
      const response = await env.ASSETS.fetch(new Request(new URL(assetPath, url), request))
      if (response.ok) return secure(response)
    }

    if (/\.[a-z0-9]+$/i.test(url.pathname)) {
      const asset = await env.ASSETS.fetch(request)
      if (asset.status !== 404) return secure(asset)
    }

    if (!routes) return secure(await env.ASSETS.fetch(request))
    return secure(await notFound(env, url))
  },
}
