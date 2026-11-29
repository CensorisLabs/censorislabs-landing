/**
 * The "your data" strip that every shared-shell app gets below its content.
 *
 * It is deliberately boring: a download, a file picker, and the snapshots the
 * app has already taken. Restoring always takes one more snapshot of what is
 * there now, so a mistaken restore is itself undoable.
 */
import { createVault } from './vault.js'

const day = () => new Date().toISOString().slice(0, 10)
const when = (ms) => new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const size = (bytes) => (bytes >= 1024 ? `${Math.round(bytes / 1024)} KB` : `${bytes} B`)

function save(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function mountBackupPanel({ appId, host }) {
  const vault = createVault({ appId })
  // The fresh-profile restore test drives this instance from outside the page.
  window.__censorisBackup = vault

  const section = document.createElement('details')
  section.className = 'app-data'
  section.innerHTML = `<summary>Your data stays on this device — keep a copy</summary>
    <div class="app-data__body">
      <p class="app-data__intro">Everything here is saved inside this app's own storage. A backup file is the copy that survives clearing the app's data, reinstalling it, or moving to another computer.</p>
      <div class="app-data__actions">
        <button type="button" class="btn btn--primary" data-vault="export">Download backup file</button>
        <button type="button" class="btn btn--outline" data-vault="import">Restore from a file</button>
        <input type="file" accept="application/json,.json" data-vault="file" hidden />
      </div>
      <div class="app-data__snapshots" data-vault="snapshots"></div>
      <p class="app-data__status" data-vault="status" role="status" aria-live="polite"></p>
    </div>`

  const status = section.querySelector('[data-vault="status"]')
  const list = section.querySelector('[data-vault="snapshots"]')
  const file = section.querySelector('[data-vault="file"]')
  const say = (message, tone = 'ok') => {
    status.textContent = message
    status.dataset.tone = tone
  }

  const renderSnapshots = () => {
    const entries = vault.snapshots()
    if (entries.length === 0) {
      list.innerHTML = '<p class="app-data__hint">Automatic snapshots appear here after you use the app, as long as the device has room to spare.</p>'
      return
    }
    list.innerHTML = `<p class="app-data__label">Automatic snapshots on this device</p>${entries
      .map(
        (entry, index) =>
          `<div class="app-data__row"><span>${when(entry.at)} · ${entry.keys} item${entry.keys === 1 ? '' : 's'} · ${size(entry.bytes)}</span><button type="button" class="btn btn--quiet" data-vault="restore" data-index="${index}">Restore</button></div>`,
      )
      .join('')}`
  }

  section.addEventListener('click', (event) => {
    const button = event.target.closest('[data-vault]')
    if (!button) return
    const action = button.dataset.vault
    if (action === 'export') {
      try {
        save(`${appId}-backup-${day()}.json`, vault.exportText())
        say('Backup downloaded. Keep it somewhere other than this device.')
      } catch (error) {
        say(error.message || 'Could not write the backup file.', 'error')
      }
    } else if (action === 'import') {
      file.click()
    } else if (action === 'restore') {
      const index = Number(button.dataset.index)
      if (!window.confirm('Replace the data on this device with this snapshot? The current state is saved as a new snapshot first.')) return
      try {
        const restored = vault.restore(index)
        say(`Restored ${restored.keys} item${restored.keys === 1 ? '' : 's'} from ${when(restored.at)}. Reopening…`)
        window.setTimeout(() => window.location.reload(), 700)
      } catch (error) {
        say(error.message || 'Could not restore that snapshot.', 'error')
      }
    }
  })

  file.addEventListener('change', async () => {
    const chosen = file.files?.[0]
    if (!chosen) return
    try {
      const report = vault.importText(await chosen.text())
      say(`Restored ${report.keys} item${report.keys === 1 ? '' : 's'}. Reopening…`)
      window.setTimeout(() => window.location.reload(), 700)
    } catch (error) {
      say(error.message || 'Could not read that backup.', 'error')
    } finally {
      file.value = ''
    }
  })

  host.append(section)

  // Record the state as it was before this visit could change it, then again
  // when the window goes away, so the newest snapshot is never more than one
  // session old.
  const quietly = () => {
    try {
      vault.snapshot()
    } catch {
      /* A full or unavailable store must not break the app. */
    }
    renderSnapshots()
  }
  window.setTimeout(quietly, 1200)
  window.addEventListener('pagehide', quietly)
  section.addEventListener('toggle', () => {
    if (section.open) quietly()
  })

  renderSnapshots()
  return section
}
