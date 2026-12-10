import { exportPayload, importPayload, persist, state, todayKey } from './store.js'
import {
  createSnapshot,
  formatBytes,
  formatSnapshotDate,
  listSnapshots,
  loadSnapshot,
  snapshotAge,
  verifySnapshot,
} from './snapshots.js'
import { closeModal, confirmDialog, downloadFile, esc, icon, openModal, toast } from './ui.js'
import { refresh } from './runtime.js'
import { encryptBackup } from './crypto-backup.js'
import { APP_FILE_PREFIX, APP_NAME } from '../shared/brand.js'

const REASON_LABEL = {
  auto: 'Automatic',
  manual: 'Manual',
  'pre-restore': 'Before restore',
  daily: 'Daily',
}

function snapshotRow(record, check) {
  const reason = REASON_LABEL[record.reason] || 'Snapshot'
  return `<div class="kc-snapshot-row">
    <div class="kc-snapshot-row__when"><b>${esc(reason)}</b><small>${esc(formatSnapshotDate(record.createdAt))} · ${esc(snapshotAge(record.createdAt))}</small></div>
    <div class="kc-snapshot-row__meta"><span class="kc-snapshot-state ${check.ok ? 'is-good' : 'is-bad'}">${check.ok ? 'Verified' : 'Damaged'}</span><small>${formatBytes(record.bytes)}</small></div>
    <button type="button" class="kc-btn kc-btn--soft kc-btn--sm" data-snapshot-restore="${esc(record.id)}" ${check.ok ? '' : 'disabled'}>${icon('undo')} Restore</button>
  </div>`
}

export function openEncryptedExport() {
  const body = `<form id="encrypted-export-form" class="kc-form">
    <div class="kc-field"><label for="enc-password">Password</label><input id="enc-password" type="password" minlength="8" autocomplete="new-password" required data-autofocus></div>
    <div class="kc-field"><label for="enc-confirm">Confirm password</label><input id="enc-confirm" type="password" minlength="8" autocomplete="new-password" required></div>
    <p class="kc-note">At least 8 characters. The password is never stored or sent anywhere; you will need it to restore this file.</p>
    <p class="kc-warning">${icon('info')} There is no password recovery. Keep the password somewhere safe.</p>
    <div class="kc-form-actions"><button type="button" class="kc-btn kc-btn--ghost" data-close-modal>Cancel</button><button class="kc-btn" type="submit">${icon('lock')} Export encrypted backup</button></div>
  </form>`

  openModal({
    title: 'Encrypted backup',
    eyebrow: 'PORTABLE RECOVERY',
    subtitle: 'A password-protected file you can move to another device.',
    size: 'sm',
    body,
    onMount(modal) {
      modal.querySelector('#encrypted-export-form').addEventListener('submit', async event => {
        event.preventDefault()
        const password = modal.querySelector('#enc-password').value
        const confirmation = modal.querySelector('#enc-confirm').value
        if (password.length < 8) { toast('Use at least 8 characters for the backup password.', 'error'); return }
        if (password !== confirmation) { toast('The passwords do not match.', 'error'); return }
        const submit = event.currentTarget.querySelector('button[type="submit"]')
        submit.disabled = true
        submit.textContent = 'Encrypting…'
        try {
          const envelope = await encryptBackup(exportPayload(), password)
          downloadFile(`${APP_FILE_PREFIX}-backup-${todayKey()}.acbak`, JSON.stringify(envelope, null, 2), 'application/json')
          state.settings.lastExport = Date.now()
          persist()
          closeModal()
          refresh()
          toast('Encrypted backup downloaded')
        } catch (error) {
          submit.disabled = false
          submit.textContent = 'Export encrypted backup'
          toast(error.message || 'Could not create the encrypted backup.', 'error')
        }
      })
    },
  })
}

export function openSnapshotRestore({ onRestored = null } = {}) {
  openModal({
    title: 'Restore a snapshot',
    eyebrow: 'RECOVERY',
    subtitle: 'Choose a saved local snapshot. The current diary is snapshotted before it is replaced.',
    size: 'md',
    body: '<div id="snapshot-list"><p class="kc-note">Checking saved snapshots…</p></div>',
    onMount(modal) {
      const list = modal.querySelector('#snapshot-list')

      const render = async () => {
        const records = await listSnapshots()
        if (!records.length) {
          list.innerHTML = `<div class="kc-empty-note"><p><b>No snapshots yet.</b> Use “Snapshot now” on the Data tab, or wait for the next automatic snapshot.</p></div>`
          return
        }
        const rows = records.map(record => ({ record, check: verifySnapshot(record) }))
        list.innerHTML = `<div class="kc-snapshot-list">${rows.map(({ record, check }) => snapshotRow(record, check)).join('')}</div>
          <p class="kc-note">${rows.filter(({ check }) => check.ok).length} of ${rows.length} snapshots passed the integrity check.</p>`

        list.querySelectorAll('[data-snapshot-restore]').forEach(button => {
          button.addEventListener('click', async () => {
            const record = await loadSnapshot(button.dataset.snapshotRestore)
            const check = verifySnapshot(record)
            if (!check.ok) { toast(check.reason || 'That snapshot is damaged.', 'error'); return }
            const when = formatSnapshotDate(record.createdAt)
            const ok = await confirmDialog({
              title: 'Restore this snapshot?',
              message: `Replace everything currently in ${APP_NAME} with the snapshot from ${when}? A safety snapshot of the current data is saved first.`,
              confirmLabel: 'Restore snapshot',
              danger: true,
            })
            if (!ok) return
            try {
              await createSnapshot(exportPayload(), 'pre-restore', { force: true })
              importPayload(check.payload)
              closeModal()
              onRestored?.()
              refresh()
              toast('Snapshot restored')
            } catch (error) {
              toast(error.message || 'That snapshot could not be restored.', 'error')
            }
          })
        })
      }

      render().catch(error => {
        list.innerHTML = `<p class="kc-warning">${icon('info')} ${esc(error.message || 'Snapshots could not be read.')}</p>`
      })
    },
  })
}
