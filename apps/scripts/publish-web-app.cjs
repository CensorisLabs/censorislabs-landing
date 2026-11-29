// Copies built apps into public/<app> so the site can serve each one from a
// same-origin folder. Only the generated bundle is copied: no sources, no
// node_modules, no Electron packaging output, and none of the internal files
// an app may leave in its public folder.
//
//   node apps/scripts/publish-web-app.cjs era-almanac
//   node apps/scripts/publish-web-app.cjs archive-explorer arthasetu calorie-calculator
const fs = require('node:fs')
const path = require('node:path')

const repo = path.resolve(__dirname, '../..')
const slugs = process.argv.slice(2).map((value) => String(value).replace(/^\.\//, ''))
if (slugs.length === 0) throw new Error('Pass at least one app folder name, for example: node apps/scripts/publish-web-app.cjs era-almanac')
for (const slug of slugs) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error(`"${slug}" is not an app folder name`)
}

/** Files that are build input or internal plumbing, never part of a release. */
const SKIP = new Set(['manus-routes.json'])
const skip = (source) => {
  const name = path.basename(source)
  return SKIP.has(name) || name.endsWith('.map') || name === '.DS_Store'
}

for (const slug of slugs) {
  const source = path.join(repo, 'apps', slug, 'dist')
  const destination = path.join(repo, 'public', slug)
  if (!fs.existsSync(path.join(source, 'index.html'))) throw new Error(`Build ${slug} before publishing its website files.`)
  fs.rmSync(destination, { recursive: true, force: true })
  fs.mkdirSync(destination, { recursive: true })
  fs.cpSync(source, destination, { recursive: true, filter: (entry) => !skip(entry) })
  console.log(`${slug} web app copied to ${destination.replace(repo + path.sep, '')}`)
}
