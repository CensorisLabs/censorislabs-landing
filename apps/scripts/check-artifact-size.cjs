/**
 * Refuses to publish a release whose downloads are incomplete or unusable.
 *
 * v1.18.0 shipped 23 assets for 13 desktop apps: two apps had no installer at
 * all, and nothing failed. This walks the apps themselves, expects one Windows
 * and/or Android installer per app that declares a build script, and checks the
 * file is present, non-trivial, a real PE/APK rather than a truncated upload,
 * and under the 100 MB cap the download page also enforces.
 *
 * Usage: node apps/scripts/check-artifact-size.cjs [release-assets]
 */
'use strict'

const { closeSync, openSync, readFileSync, readSync, readdirSync, statSync, existsSync } = require('node:fs')
const path = require('node:path')

const root = process.argv[2] || 'release-assets'
const LIMIT = 100 * 1024 * 1024
/** A portable Electron build is ~80 MB and an APK ~3 MB; anything smaller is a stub. */
const MINIMUM = { '.exe': 20 * 1024 * 1024, '.apk': 1024 * 1024 }
const MAGIC = { '.exe': Buffer.from('MZ'), '.apk': Buffer.from([0x50, 0x4b, 0x03, 0x04]) }

const appsDir = path.join(__dirname, '..')

/** Every app that declares a build script must produce the matching installer. */
function expectedAssets() {
  const expected = []
  for (const app of readdirSync(appsDir)) {
    const manifest = path.join(appsDir, app, 'package.json')
    if (!existsSync(manifest)) continue
    const { scripts = {} } = JSON.parse(readFileSync(manifest, 'utf8'))
    if (scripts['windows:build']) expected.push({ app, name: `${app}-windows.exe` })
    if (scripts['android:build']) expected.push({ app, name: `${app}-android.apk` })
  }
  return expected
}

function check(name, extension) {
  const file = path.join(root, name)
  if (!existsSync(file)) return `${name}: missing — the build produced no such installer`
  const bytes = statSync(file).size
  const mb = (bytes / 1024 / 1024).toFixed(2)
  if (bytes > LIMIT) return `${name}: ${mb} MB exceeds the ${LIMIT / 1024 / 1024} MB cap`
  if (bytes < MINIMUM[extension]) return `${name}: ${mb} MB is too small to be a real installer`
  const magic = MAGIC[extension]
  const head = Buffer.alloc(magic.length)
  const handle = openSync(file, 'r')
  try {
    readSync(handle, head, 0, magic.length, 0)
  } finally {
    closeSync(handle)
  }
  if (!head.equals(magic)) {
    return `${name}: not a valid ${extension === '.exe' ? 'Windows executable' : 'APK'} (bad file header)`
  }
  console.log(`  ${name}: ${mb} MB`)
  return null
}

if (!existsSync(root)) throw new Error(`No asset directory at ${root}`)

const expected = expectedAssets()
if (expected.length === 0) throw new Error('No app declares a build script to verify against.')

console.log(`Verifying ${expected.length} installers in ${root}`)
const failures = expected.map(({ name }) => check(name, path.extname(name))).filter(Boolean)

const shippable = new Set(expected.map(({ name }) => name))
for (const entry of readdirSync(root)) {
  if (/\.(apk|exe)$/i.test(entry) && !shippable.has(entry)) {
    console.warn(`  note: ${entry} is not expected from any app build and will still be uploaded`)
  }
}

if (failures.length > 0) {
  console.error(`\nInstaller check failed for ${failures.length} of ${expected.length} assets:`)
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exitCode = 1
} else {
  console.log(`All ${expected.length} installers are present, plausible and under 100 MB.`)
}
