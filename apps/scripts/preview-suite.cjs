// Temporary harness: serves every companion app's build under /<app>/.
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const apps = fs.readdirSync(root).filter((name) => fs.existsSync(path.join(root, name, 'dist', 'index.html')))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.png': 'image/png',
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const [prefix, ...rest] = url.pathname.split('/').filter(Boolean)
  if (!apps.includes(prefix)) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(apps.map((app) => `<a href="/${app}/">${app}</a>`).join('<br>'))
    return
  }
  let file = path.join(root, prefix, 'dist', rest.join('/') || 'index.html')
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain' })
    res.end('not found')
    return
  }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' })
  fs.createReadStream(file).pipe(res)
}).listen(5260, () => console.log(`suite on http://localhost:5260 (${apps.length} apps)`))
