import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const path = join(process.cwd(), 'dist', 'sw.js')
const build = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)
try {
  const source = readFileSync(path, 'utf8')
  writeFileSync(path, source.replaceAll('__CACHE_VERSION__', build), 'utf8')
  console.log(`Stamped service worker cache: ${build}`)
} catch (error) {
  console.error('Could not stamp dist/sw.js:', error)
  process.exitCode = 1
}
