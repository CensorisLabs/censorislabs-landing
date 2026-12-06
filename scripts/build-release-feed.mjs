import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const endpoint = 'https://api.github.com/repos/CensorisLabs/censorislabs-landing/releases?per_page=20'
const output = join(process.cwd(), 'dist', 'releases.xml')

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function feed(releases) {
  const now = new Date().toUTCString()
  const items = releases.map(release => {
    const url = release.html_url || 'https://github.com/CensorisLabs/censorislabs-landing/releases'
    const title = release.name || release.tag_name || 'Release'
    const published = release.published_at ? new Date(release.published_at).toUTCString() : now
    const body = String(release.body || '').replace(/\s+/g, ' ').trim().slice(0, 600)
    return `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(url)}</link>
      <guid>${escapeXml(url)}</guid>
      <pubDate>${published}</pubDate>
      <description>${escapeXml(body)}</description>
    </item>`
  }).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>CensorisLabs releases</title>
    <link>https://www.censorislabs.online/#/status</link>
    <atom:link href="https://www.censorislabs.online/releases.xml" rel="self" type="application/rss+xml" />
    <description>Published CensorisLabs installers and release notes, generated from the public release feed.</description>
    <language>en</language>
    <lastBuildDate>${now}</lastBuildDate>
    <generator>CensorisLabs build</generator>
${items}
  </channel>
</rss>
`
}

try {
  const response = await fetch(endpoint, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'CensorisLabs build feed',
    },
  })
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`)
  const releases = await response.json()
  writeFileSync(output, feed(Array.isArray(releases) ? releases : []), 'utf8')
  console.log(`Wrote ${Array.isArray(releases) ? releases.length : 0} releases to dist/releases.xml`)
} catch (error) {
  writeFileSync(output, feed([]), 'utf8')
  console.warn('Release feed API unavailable; wrote an empty valid feed.', error.message)
}
