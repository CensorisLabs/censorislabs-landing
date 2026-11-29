#!/usr/bin/env node
/**
 * Lists the apps that mount the shared backup panel, as JSON.
 *
 * Those are the apps whose entries import `src/shared/shell.js`, which in turn
 * mounts `apps/shared/backup.js` and installs `window.__censorisBackup`. CI uses
 * this list to run the fresh-profile restore test over each of them, so a new
 * shell app is covered without editing the workflow.
 *
 *   node apps/scripts/backup-apps.cjs        → ["calorie-calculator", …]
 */
'use strict'

const fs = require('node:fs')
const path = require('node:path')

const appsDir = path.join(__dirname, '..')
const SHELL_IMPORT = /from\s+['"][^'"]*\/shell\.js['"]/

function hasShellImport(dir) {
  for (const entry of ['main.js', 'main.ts', 'main.jsx', 'main.tsx']) {
    const file = path.join(dir, 'src', entry)
    if (!fs.existsSync(file)) continue
    if (SHELL_IMPORT.test(fs.readFileSync(file, 'utf8'))) return true
  }
  return false
}

const apps = fs
  .readdirSync(appsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .filter((entry) => fs.existsSync(path.join(appsDir, entry.name, 'package.json')))
  .filter((entry) => hasShellImport(path.join(appsDir, entry.name)))
  .map((entry) => entry.name)
  .sort()

process.stdout.write(`${JSON.stringify(apps)}\n`)
