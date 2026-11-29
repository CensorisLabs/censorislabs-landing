const { app, BrowserWindow, session, shell } = require('electron')
const path = require('node:path')

// Book lookups and the OCR engine are the only things this app fetches, and
// only when a button is pressed. Everything else stays on the device, so only
// the camera for cover scans and the optional reading reminder are granted.
const ALLOWED_PERMISSIONS = new Set(['media', 'notifications'])

function createWindow() {
  const window = new BrowserWindow({
    width: 1180,
    height: 900,
    minWidth: 360,
    minHeight: 620,
    backgroundColor: '#f7f4ee',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  })
  window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  // External links open in the real browser rather than in a chromeless
  // window with no address bar.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission))
  })
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
