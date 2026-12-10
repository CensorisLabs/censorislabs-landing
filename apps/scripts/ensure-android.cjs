const { existsSync } = require('node:fs')
const { execFileSync } = require('node:child_process')

if (!existsSync('android')) {
  execFileSync(process.execPath, [require.resolve('@capacitor/cli/bin/capacitor', { paths: [process.cwd()] }), 'add', 'android'], { stdio: 'inherit', cwd: process.cwd() })
}
