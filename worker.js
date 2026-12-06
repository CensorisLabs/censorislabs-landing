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

const FEED_ENDPOINT = 'https://api.github.com/repos/CensorisLabs/censorislabs-landing/releases?per_page=15'
const FEED_CACHE_SECONDS = 600

function secure(response) {
  const headers = new Headers(response.headers)
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function releaseFeed(releases) {
  const now = new Date().toUTCString()
  const items = releases.map(release => {
    const url = release.html_url || 'https://github.com/CensorisLabs/censorislabs-landing/releases'
    const title = release.name || release.tag_name || 'Release'
    const published = release.published_at ? new Date(release.published_at).toUTCString() : now
    const body = String(release.body || '').replace(/\s+/g, ' ').trim().slice(0, 600)
    return [
      '    <item>',
      `      <title>${escapeXml(title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid>${escapeXml(url)}</guid>`,
      `      <pubDate>${published}</pubDate>`,
      `      <description>${escapeXml(body)}</description>`,
      '    </item>',
    ].join('\n')
  }).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>CensorisLabs releases</title>
    <link>https://www.censorislabs.online/#/status</link>
    <atom:link href="https://www.censorislabs.online/releases.xml" rel="self" type="application/rss+xml" />
    <description>Published CensorisLabs installers and release notes, straight from the public release feed.</description>
    <language>en</language>
    <lastBuildDate>${now}</lastBuildDate>
    <generator>CensorisLabs release worker</generator>
${items}
  </channel>
</rss>
`
}

function fallbackFeed() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>CensorisLabs releases</title>
    <link>https://www.censorislabs.online/#/status</link>
    <description>The release feed is temporarily unavailable. Browse the release status page or the field notes feed.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
  </channel>
</rss>
`
}

async function serveReleaseFeed() {
  try {
    const response = await fetch(FEED_ENDPOINT, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'CensorisLabs release feed',
      },
    })
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`)
    const releases = await response.json()
    const xml = releaseFeed(Array.isArray(releases) ? releases : [])
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': `public, max-age=${FEED_CACHE_SECONDS}`,
      },
    })
  } catch {
    return new Response(fallbackFeed(), {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
        'X-Release-Feed': 'fallback',
      },
    })
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname === '/.well-known/security.txt') {
      const asset = new URL('/security.txt', url)
      return secure(await env.ASSETS.fetch(new Request(asset, request)))
    }
    if (url.pathname === '/releases.xml') {
      let cache
      try {
        cache = typeof caches !== 'undefined' ? caches.default : undefined
      } catch {
        cache = undefined
      }
      if (cache) {
        try {
          const cached = await cache.match(request)
          if (cached) return secure(cached)
        } catch {
          // Cache access is optional; continue to the live feed.
        }
      }
      const response = await serveReleaseFeed()
      if (cache && response.headers.get('X-Release-Feed') !== 'fallback') {
        try {
          ctx?.waitUntil(cache.put(request, response.clone()))
        } catch {
          // Serving the feed matters more than caching it.
        }
      }
      return secure(response)
    }
    return secure(await env.ASSETS.fetch(request))
  },
}
