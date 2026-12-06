import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const swPath = join(root, 'dist', 'sw.js')
const manifestPath = join(root, 'dist', 'asset-manifest.json')
const build = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)

function collectPrecache() {
  if (!existsSync(manifestPath)) return []
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const assets = new Set()
  for (const entry of Object.values(manifest)) {
    if (entry.file) assets.add(`/${entry.file}`)
    for (const file of entry.css ?? []) assets.add(`/${file}`)
    for (const file of entry.assets ?? []) {
      if (/\.(?:js|css|woff2?)$/.test(file)) assets.add(`/${file}`)
    }
  }
  return [...assets].filter(path => existsSync(join(root, 'dist', path))).sort()
}

try {
  const precache = collectPrecache()
  const source = readFileSync(swPath, 'utf8')
    .replaceAll('__CACHE_VERSION__', build)
    .replaceAll('__PRECACHE_ASSETS__', JSON.stringify(precache))
  writeFileSync(swPath, source, 'utf8')
  console.log(`Stamped service worker cache: ${build} (${precache.length} precached assets)`)
} catch (error) {
  console.error('Could not stamp dist/sw.js:', error)
  process.exitCode = 1
}
