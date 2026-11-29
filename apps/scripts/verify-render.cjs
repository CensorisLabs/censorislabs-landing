#!/usr/bin/env node
/**
 * Fails the build when a packaged desktop app opens a blank window.
 *
 * The v1.18.0 Windows installers shipped an app.asar whose index.html asked for
 * `/assets/…`, which under `file://` resolves to the drive root. Every window came
 * up empty and no build step noticed, because `vite build` succeeds either way.
 *
 * This script launches the real packaged executable (the same app.asar that goes
 * into the installer) with a remote-debugging port, then asks the live renderer
 * how much it actually drew. A window with no text and no controls fails the run.
 *
 * Usage:
 *   node apps/scripts/verify-render.cjs <win-unpacked dir | .exe | .asar> [...]
 *   node apps/scripts/verify-render.cjs --electron <electron.exe> <file.asar>
 *
 * Exit codes: 0 = every target rendered content, 1 = at least one did not.
 */
'use strict'

const { spawn, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')

/** A real screen has more text than this; an empty <div id="root"> has none. */
const MIN_TEXT_LENGTH = 40
/** Give the Chromium process this long to expose a debuggable page. */
const LAUNCH_TIMEOUT_MS = 45_000
/** Give the renderer this long to mount its first screen. */
const RENDER_TIMEOUT_MS = 15_000

const log = (...parts) => console.log(...parts)

function fail(message) {
  console.error(message)
  process.exitCode = 1
}

function parseArgs(argv) {
  const targets = []
  let electron = process.env.ELECTRON_EXE || ''
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    if (arg === '--electron') {
      electron = argv[index + 1] || ''
      index += 1
    } else if (arg.startsWith('--electron=')) {
      electron = arg.slice('--electron='.length)
    } else {
      targets.push(arg)
    }
  }
  return { targets, electron }
}

/** Accept an installer-ready directory, an executable, or a bare app.asar. */
function resolveTarget(target) {
  const resolved = path.resolve(target)
  if (!fs.existsSync(resolved)) throw new Error(`No such file or directory: ${target}`)
  const stats = fs.statSync(resolved)

  if (stats.isDirectory()) {
    const exe = fs
      .readdirSync(resolved)
      .filter((name) => name.toLowerCase().endsWith('.exe'))
      .find((name) => !/^(elevate|squirrel|uninstall|crashpad)/i.test(name))
    if (!exe) throw new Error(`No application .exe inside ${target}`)
    return { kind: 'exe', launchPath: path.join(resolved, exe), label: exe }
  }

  const name = path.basename(resolved)
  if (name.toLowerCase().endsWith('.asar')) return { kind: 'asar', launchPath: resolved, label: name }
  return { kind: 'exe', launchPath: resolved, label: name }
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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function fetchJson(url, timeoutMs = 2000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function waitForPageTarget(port, deadline) {
  const listUrl = `http://127.0.0.1:${port}/json/list`
  while (Date.now() < deadline) {
    const targets = await fetchJson(listUrl)
    const page = (Array.isArray(targets) ? targets : []).find(
      (entry) => entry.type === 'page' && typeof entry.webSocketDebuggerUrl === 'string',
    )
    if (page) return page
    await sleep(150)
  }
  return null
}

/** Minimal CDP client: one socket, request ids, collected console errors. */
function connect(webSocketUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(webSocketUrl)
    const pending = new Map()
    const events = []
    let nextId = 1

    const ready = setTimeout(() => reject(new Error('Timed out opening the debugger socket')), 10_000)

    socket.addEventListener('open', () => {
      clearTimeout(ready)
      resolve({
        events,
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
      if (message.id && pending.has(message.id)) {
        const call = pending.get(message.id)
        pending.delete(message.id)
        if (message.error) call.reject(new Error(message.error.message || 'Debugger command failed'))
        else call.resolve(message.result)
        return
      }
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        const { text, url } = message.params.entry
        events.push(url && !text.includes(url) ? `${text} (${url})` : text)
      } else if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params.exceptionDetails
        events.push(details.exception?.description || details.text || 'Uncaught exception')
      }
    })

    socket.addEventListener('error', () => {
      clearTimeout(ready)
      reject(new Error(`Could not connect to the debugger at ${webSocketUrl}`))
    })
  })
}

const MEASURE = `(() => {
  const body = document.body;
  const root = document.getElementById('root') || document.getElementById('app') || body;
  const text = ((body && body.innerText) || '').replace(/\\s+/g, ' ').trim();
  return {
    readyState: document.readyState,
    title: document.title,
    rootChildren: root ? root.children.length : 0,
    textLength: text.length,
    textSample: text.slice(0, 90),
    controls: document.querySelectorAll('button, a[href], input, select, textarea, [role="button"]').length,
    scripts: document.scripts.length,
    url: location.href,
  };
})()`

async function measure(client) {
  const result = await client.send('Runtime.evaluate', {
    expression: MEASURE,
    returnByValue: true,
    awaitPromise: true,
  })
  return result?.result?.value ?? null
}

function killTree(child) {
  if (!child || child.exitCode !== null) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    child.kill('SIGKILL')
  }
}

async function checkTarget(target, electron) {
  const resolved = resolveTarget(target)
  let command = resolved.launchPath
  const args = []
  if (resolved.kind === 'asar') {
    if (!electron) throw new Error('Pass --electron <electron.exe> (or ELECTRON_EXE) when checking an .asar file')
    command = path.resolve(electron)
    args.push(resolved.launchPath)
  }

  const port = await findFreePort()
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'censoris-render-'))
  args.push(
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--disable-features=CalculateNativeWinOcclusion',
  )

  const started = Date.now()
  const child = spawn(command, args, {
    cwd: path.dirname(command),
    stdio: 'ignore',
    windowsHide: true,
  })
  let client = null
  try {
    const page = await waitForPageTarget(port, started + LAUNCH_TIMEOUT_MS)
    if (!page) throw new Error('The app never opened a page (no renderer target after 45 s)')

    client = await connect(page.webSocketDebuggerUrl)
    await client.send('Log.enable')
    await client.send('Runtime.enable')

    const deadline = Date.now() + RENDER_TIMEOUT_MS
    let metrics = null
    while (Date.now() < deadline) {
      try {
        metrics = await measure(client)
      } catch {
        metrics = null
      }
      if (metrics && metrics.readyState === 'complete' && metrics.textLength > 0) break
      await sleep(200)
    }
    if (!metrics) throw new Error('Could not read the rendered page')

    // Let late React effects land before judging the final frame.
    await sleep(400)
    const settled = (await measure(client).catch(() => null)) || metrics
    const elapsed = Date.now() - started
    const rendered = settled.rootChildren > 0 && settled.textLength >= MIN_TEXT_LENGTH

    const detail = `${settled.textLength} characters, ${settled.controls} controls, ${elapsed} ms`
    if (rendered) {
      log(`  PASS ${target}`)
      log(`       ${settled.title || '(untitled)'} — ${detail}`)
      log(`       "${settled.textSample}"`)
    } else {
      fail(`  FAIL ${target}`)
      fail(`       window rendered nothing — ${detail}`)
      for (const event of client.events.slice(0, 4)) fail(`       console: ${event.split('\n')[0]}`)
      if (client.events.length === 0) fail('       console: no errors were logged, so the window mounted an empty root')
    }
    return rendered
  } finally {
    if (client) client.close()
    killTree(child)
    await sleep(300)
    fs.rmSync(profile, { recursive: true, force: true })
  }
}

async function main() {
  const { targets, electron } = parseArgs(process.argv.slice(2))
  if (targets.length === 0) {
    console.error('Usage: node apps/scripts/verify-render.cjs <win-unpacked dir | .exe | .asar> [...]')
    process.exitCode = 1
    return
  }

  log(`Checking ${targets.length} packaged app${targets.length === 1 ? '' : 's'} for a blank window`)
  const results = []
  for (const target of targets) {
    try {
      results.push({ target, rendered: await checkTarget(target, electron) })
    } catch (error) {
      fail(`  FAIL ${target}`)
      fail(`       ${error.message}`)
      results.push({ target, rendered: false })
    }
  }

  const blank = results.filter((result) => !result.rendered)
  if (blank.length > 0) {
    fail(
      `\n${blank.length} of ${results.length} packaged app${results.length === 1 ? '' : 's'} would open a blank window:`,
    )
    for (const result of blank) fail(`  - ${result.target}`)
    process.exitCode = 1
    return
  }
  log(`\nAll ${results.length} packaged app${results.length === 1 ? '' : 's'} rendered content.`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
