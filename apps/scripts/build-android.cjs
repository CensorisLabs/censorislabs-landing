const { existsSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const path = require('node:path')

const appRoot = process.cwd()
const capacitor = require.resolve('@capacitor/cli/bin/capacitor', { paths: [process.cwd()] })
const run = (args, cwd = appRoot) => execFileSync(process.execPath, [capacitor, ...args], { cwd, stdio: 'inherit' })

if (!existsSync(path.join(appRoot, 'android'))) run(['add', 'android'])
run(['sync', 'android'])

const androidRoot = path.join(appRoot, 'android')
const signedRelease = existsSync(path.join(androidRoot, 'app', 'release-keystore.jks')) && existsSync(path.join(androidRoot, 'keystore.properties'))
const task = signedRelease ? 'assembleRelease' : 'assembleDebug'
const gradle = path.join(androidRoot, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')
execFileSync(gradle, [task], { cwd: androidRoot, stdio: 'inherit', shell: process.platform === 'win32' })
console.log(`Android ${signedRelease ? 'signed release' : 'debug'} APK: android/app/build/outputs/apk/${signedRelease ? 'release' : 'debug'}/app-${signedRelease ? 'release' : 'debug'}.apk`)
