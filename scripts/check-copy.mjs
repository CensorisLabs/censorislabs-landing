import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = process.cwd()
const failures = []

const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
if (packageJson.version === '0.0.0') failures.push('package.json still uses placeholder version 0.0.0')
for (const dependency of ['three', '@react-three/fiber']) {
  if (packageJson.dependencies?.[dependency] || packageJson.devDependencies?.[dependency]) {
    failures.push(`Unused rendering dependency is still installed: ${dependency}`)
  }
}

const banned = [
  ['Censoris, a private finance tracker', 'index.html still describes the old two-product lineup'],
  ['Two instruments of digital independence', 'Ecosystem still describes the old two-product lineup'],
  ['BUILD v0.0.0', 'Footer still exposes the placeholder build version'],
]

function walk(directory) {
  return readdirSync(directory).flatMap(name => {
    if (name === 'node_modules' || name === 'dist' || name === '.git') return []
    const path = join(directory, name)
    const stat = statSync(path)
    if (stat.isDirectory()) return walk(path)
    return /\.(?:tsx?|html|json|xml|webmanifest|md)$/.test(name) ? [path] : []
  })
}

const files = [...walk(join(root, 'src')), ...walk(join(root, 'public')), join(root, 'index.html')]

for (const file of files) {
  const source = readFileSync(file, 'utf8')
  for (const [needle, reason] of banned) {
    if (source.includes(needle)) failures.push(`${relative(root, file)}: ${reason}`)
  }
}

if (failures.length) {
  console.error('Copy and dependency checks failed:')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(`Copy and dependency checks passed across ${files.length} files.`)
