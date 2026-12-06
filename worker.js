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

function fallbackFeed() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>CensorisLabs releases</title>
    <link>https://www.censorislabs.online/#/status</link>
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
    return secure(await env.ASSETS.fetch(request))
  },
}
