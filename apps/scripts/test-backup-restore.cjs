#!/usr/bin/env node
/**
 * Proves a backup file really restores into a fresh Electron profile.
 *
 * Two separate `--user-data-dir` profiles are opened, which is exactly what a
 * reinstall (or "clear site data") leaves behind: an empty localStorage. Data
 * is written into the first profile, exported through the app's own backup
 * panel module, and imported into the second profile, which starts empty.
 *
 * Usage:
 *   node apps/scripts/test-backup-restore.cjs [app directory] [--electron <exe>]
 *
 * The app must be built (`npm run build`) and have electron installed. Exit
 * code 0 means the data survived the move; 1 means it did not.
 */
'use strict'

const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')

const LAUNCH_TIMEOUT_MS = 45_000
const READY_TIMEOUT_MS = 20_000
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const log = (...parts) => console.log(...parts)

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

async function fetchJson(url, timeoutMs = 2000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    return response.ok ? await response.json() : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function waitForPage(port, deadline) {
  while (Date.now() < deadline) {
    const targets = await fetchJson(`http://127.0.0.1:${port}/json/list`)
    const page = (Array.isArray(targets) ? targets : []).find(
      (entry) => entry.type === 'page' && typeof entry.webSocketDebuggerUrl === 'string',
    )
    if (page) return page
    await sleep(150)
  }
  return null
}

/** Minimal CDP client: request ids, exceptions surfaced as errors. */
function connect(webSocketUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(webSocketUrl)
    const pending = new Map()
    let nextId = 1
    const ready = setTimeout(() => reject(new Error('Timed out opening the debugger socket')), 10_000)

    socket.addEventListener('open', () => {
      clearTimeout(ready)
      resolve({
        send(method, params = {}) {
          const id = nextId
          nextId += 1
          return new Promise((resolveCall, rejectCall) => {
            pending.set(id, { resolve: resolveCall, reject: rejectCall })
            socket.send(JSON.stringify({ id, method, params }))
          })
        },
        close() {
          try {
            socket.close()
          } catch {
            /* Already closed. */
          }
        },
      })
    })
    socket.addEventListener('message', (event) => {
      let message
      try {
        message = JSON.parse(event.data)
      } catch {
        return
      }
      const call = message.id && pending.get(message.id)
      if (!call) return
      pending.delete(message.id)
      if (message.error) call.reject(new Error(message.error.message || 'Debugger command failed'))
      else call.resolve(message.result)
    })
    socket.addEventListener('error', () => {
      clearTimeout(ready)
      reject(new Error(`Could not connect to the debugger at ${webSocketUrl}`))
    })
  })
}

async function evaluate(client, expression) {
  const result = await client.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  })
  if (result?.exceptionDetails) {
    const details = result.exceptionDetails
    throw new Error(details.exception?.description || details.text || 'Evaluation failed')
  }
  return result?.result?.value
}

function killTree(child) {
  if (!child || child.exitCode !== null) return
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else child.kill('SIGKILL')
}

async function openProfile(electron, appDir, label) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `censoris-${label}-`))
  const port = await findFreePort()
  const child = spawn(
    electron,
    [
      appDir,
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-features=CalculateNativeWinOcclusion',
    ],
    { cwd: appDir, stdio: 'ignore', windowsHide: true },
  )
  const page = await waitForPage(port, Date.now() + LAUNCH_TIMEOUT_MS)
  if (!page) {
    killTree(child)
    throw new Error(`${label}: the app never opened a page`)
  }
  const client = await connect(page.webSocketDebuggerUrl)
  const deadline = Date.now() + READY_TIMEOUT_MS
  while (Date.now() < deadline) {
    const state = await evaluate(client, 'document.readyState').catch(() => null)
    if (state === 'complete' && (await evaluate(client, 'typeof window.__censorisBackup').catch(() => null)) === 'object') break
    await sleep(200)
  }
  const hook = await evaluate(client, 'typeof window.__censorisBackup').catch(() => 'undefined')
  if (hook !== 'object') {
    client.close()
    killTree(child)
    fs.rmSync(profile, { recursive: true, force: true })
    throw new Error(`${label}: the backup panel did not mount (window.__censorisBackup is ${hook})`)
  }
  return { client, child, profile }
}

async function closeProfile(session) {
  session.client.close()
  killTree(session.child)
  await sleep(400)
  fs.rmSync(session.profile, { recursive: true, force: true })
}

async function main() {
  const argv = process.argv.slice(2)
  let appDir = ''
  let electron = process.env.ELECTRON_EXE || ''
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--electron') {
      electron = argv[index + 1]
      index += 1
    } else if (argv[index].startsWith('--electron=')) {
      electron = argv[index].slice('--electron='.length)
    } else if (!appDir) appDir = argv[index]
  }
  appDir = path.resolve(appDir || path.join(__dirname, '..', 'calorie-calculator'))
  if (!fs.existsSync(path.join(appDir, 'dist', 'index.html'))) throw new Error(`${appDir} is not built (no dist/index.html)`)
  if (!electron) {
    try {
      electron = require(path.join(appDir, 'node_modules', 'electron'))
    } catch {
      throw new Error('Pass --electron <electron executable> when the app has no electron dependency installed')
    }
  }
  // The app is launched with its own working directory, and Windows resolves a
  // relative executable against that directory, not this one.
  electron = path.resolve(electron)
  if (!fs.existsSync(electron)) throw new Error(`Electron is not installed at ${electron}`)

  const appId = JSON.parse(fs.readFileSync(path.join(appDir, 'package.json'), 'utf8')).name || path.basename(appDir)
  log(`Restoring a backup into a fresh profile: ${path.basename(appDir)}`)

  const source = await openProfile(electron, appDir, 'profile-a')
  let backup = ''
  let snapshots = 0
  try {
    const panel = await evaluate(source.client, `(() => { const node = document.querySelector('.app-data'); return node ? node.querySelector('summary').textContent.trim() : '' })()`)
    if (!panel) throw new Error('the "your data" panel is missing from the rendered app')
    log(`  panel: ${panel}`)

    backup = await evaluate(
      source.client,
      `(async () => {
        localStorage.clear()
        localStorage.setItem('censoris-diary-test', JSON.stringify({ entries: [{ day: '2026-11-29', note: 'chapel at dawn' }] }))
        localStorage.setItem('censoris-theme-test', 'ember')
        window.__censorisBackup.snapshot()
        const text = window.__censorisBackup.exportText()
        return JSON.stringify({ text, snapshots: window.__censorisBackup.snapshots().length })
      })()`,
    ).then((value) => JSON.parse(value))
    snapshots = backup.snapshots
    backup = backup.text
    if (snapshots < 1) throw new Error('the first profile did not record a snapshot')
    if (!backup.includes('censoris-diary-test')) throw new Error('the exported file is missing the diary key')
    log(`  exported: ${backup.length} characters, ${snapshots} snapshot(s)`)
  } finally {
    await closeProfile(source)
  }

  const target = await openProfile(electron, appDir, 'profile-b')
  try {
    const before = await evaluate(target.client, `localStorage.getItem('censoris-diary-test')`)
    if (before !== null) throw new Error('the second profile was not fresh')

    const restored = await evaluate(
      target.client,
      `(async () => {
        localStorage.setItem('censoris-stale-test', 'left over from before the restore')
        const report = window.__censorisBackup.importText(${JSON.stringify(backup)})
        return JSON.stringify({
          report,
          diary: localStorage.getItem('censoris-diary-test'),
          theme: localStorage.getItem('censoris-theme-test'),
          stale: localStorage.getItem('censoris-stale-test'),
          snapshots: window.__censorisBackup.snapshots().length,
        })
      })()`,
    ).then((value) => JSON.parse(value))

    const expected = JSON.stringify({ entries: [{ day: '2026-11-29', note: 'chapel at dawn' }] })
    if (restored.diary !== expected) throw new Error(`the diary did not come back: ${restored.diary}`)
    if (restored.theme !== 'ember') throw new Error(`the second key did not come back: ${restored.theme}`)
    if (restored.stale !== null) throw new Error('data that was not in the backup was left behind')
    if (restored.report.keys !== 2) throw new Error(`restored ${restored.report.keys} keys instead of 2`)
    if (restored.snapshots < 1) throw new Error('the restored profile kept no snapshot of its previous state')
    log(`  restored into an empty profile: ${restored.report.keys} keys, ${restored.snapshots} snapshot(s)`)
  } finally {
    await closeProfile(target)
  }

  log(`PASS ${appId}: a backup file restored into a fresh profile`)
}

main().catch((error) => {
  fail(`FAIL ${error.message}`)
  process.exitCode = 1
})
