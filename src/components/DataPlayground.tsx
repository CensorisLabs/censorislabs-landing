import { useEffect, useRef, useState } from 'react'

import { useLanguage } from '../i18n'

type Note = { id: string; text: string }

const KEY = 'censorislabs-playground-notes'

export default function DataPlayground() {
  const { t } = useLanguage()
  const [notes, setNotes] = useState<Note[]>(() => {
    try {
      const saved = localStorage.getItem(KEY)
      const parsed = saved ? JSON.parse(saved) as Note[] : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })
  const [draft, setDraft] = useState('')
  const [message, setMessage] = useState('')
  const [clearArmed, setClearArmed] = useState(false)
  const [pendingImport, setPendingImport] = useState<Note[] | null>(null)
  const clearTimer = useRef<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(notes))
  }, [notes])

  useEffect(() => () => {
    if (clearTimer.current) window.clearTimeout(clearTimer.current)
  }, [])

  const clearNotes = () => {
    if (!clearArmed) {
      setClearArmed(true)
      clearTimer.current = window.setTimeout(() => setClearArmed(false), 4000)
      return
    }
    if (clearTimer.current) window.clearTimeout(clearTimer.current)
    setClearArmed(false)
    setPendingImport(null)
    setNotes([])
    setMessage(t('Cleared this browser copy.', 'इस ब्राउज़र की प्रति साफ़ कर दी।'))
  }

  const add = () => {
    const text = draft.trim()
    if (!text) return
    setNotes(current => [{ id: crypto.randomUUID(), text }, ...current])
    setDraft('')
    setClearArmed(false)
    setMessage(t('Saved to this browser only.', 'सिर्फ़ इस ब्राउज़र में सहेजा गया।'))
  }

  const confirmImport = () => {
    if (!pendingImport) return
    setNotes(pendingImport)
    setMessage(t(`Replaced this browser copy with ${pendingImport.length} imported note${pendingImport.length === 1 ? '' : 's'}.`, `इस ब्राउज़र की प्रति ${pendingImport.length} आयातित नोट से बदल दी।`))
    setPendingImport(null)
  }

  const removeNote = (id: string) => {
    setNotes(current => current.filter(note => note.id !== id))
    setMessage(t('Removed one local note.', 'एक स्थानीय नोट हटा दिया।'))
  }

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ format: 'censorislabs-playground', version: 1, notes }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'censorislabs-playground.json'
    link.click()
    URL.revokeObjectURL(url)
    setMessage(t('Exported a file you own.', 'आपकी अपनी फ़ाइल निर्यात हुई।'))
  }

  const importData = async (file?: File) => {
    if (!file) return
    if (file.size > 1_000_000) {
      setMessage(t('That file is larger than 1 MB. Playground exports are much smaller.', 'वह फ़ाइल 1 MB से बड़ी है। प्लेग्राउंड निर्यात इससे बहुत छोटे होते हैं।'))
      if (fileRef.current) fileRef.current.value = ''
      return
    }
    try {
      const parsed = JSON.parse(await file.text()) as { notes?: Note[] }
      if (!Array.isArray(parsed.notes)) throw new Error('No notes array')
      const clean = parsed.notes.filter(note => typeof note?.text === 'string').map(note => ({ id: crypto.randomUUID(), text: note.text }))
      if (notes.length > 0) {
        setPendingImport(clean)
        setMessage('')
      } else {
        setNotes(clean)
        setMessage(t(`Imported ${clean.length} note${clean.length === 1 ? '' : 's'} from your file.`, `आपकी फ़ाइल से ${clean.length} नोट आयात हुए।`))
      }
    } catch {
      setMessage(t('That file is not a playground export.', 'यह फ़ाइल प्लेग्राउंड निर्यात नहीं है।'))
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  useEffect(() => {
    const raw = sessionStorage.getItem('censorislabs-file-handoff')
    if (!raw) return
    sessionStorage.removeItem('censorislabs-file-handoff')
    try {
      const handoff = JSON.parse(raw) as { name?: string; text?: string }
      if (typeof handoff.text !== 'string') return
      const file = new File([handoff.text], handoff.name || 'shared.json', { type: 'application/json' })
      void importData(file)
    } catch {
      setMessage(t('That shared file could not be read.', 'वह साझा फ़ाइल पढ़ी नहीं जा सकी।'))
    }
  }, [])

  return (
    <section className="section suite-page" aria-labelledby="playground-title">
      <div className="container">
        <a className="suite-back" href="#top">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{t('DATA PLAYGROUND · EXPORT AND IMPORT', 'डेटा प्लेग्राउंड · निर्यात और आयात')}</p>
        <h1 className="suite-page-title" id="playground-title">{t('Your data should be a file.', 'आपका डेटा एक फ़ाइल होना चाहिए।')}</h1>
        <p className="suite-lede">
          {t('Add a note, export it as JSON, edit the file, and import it back. Everything happens in this tab. There is no account, no upload, and no server-side copy.', 'एक नोट जोड़ें, उसे JSON में निर्यात करें, फ़ाइल संपादित करें, और वापस आयात करें। सब कुछ इस टैब में होता है। कोई खाता नहीं, कोई अपलोड नहीं, कोई सर्वर-साइड प्रति नहीं।')}
        </p>

        <div className="bp-playground">
          <div>
            <label className="bp-playground__label" htmlFor="playground-draft">{t('NEW NOTE', 'नया नोट')}</label>
            <textarea id="playground-draft" value={draft} maxLength={4000} onChange={event => setDraft(event.target.value)} placeholder={t('Something you want to keep on your own disk…', 'कुछ जो आप अपनी डिस्क पर रखना चाहें…')} rows={3} />
            <div className="bp-playground__actions">
              <button type="button" className="bp-btn bp-btn--solid" onClick={add}>[ {t('ADD NOTE', 'नोट जोड़ें')} ]</button>
              <button type="button" className="bp-btn" onClick={exportData} disabled={!notes.length}>[ {t('EXPORT JSON', 'JSON निर्यात')} ]</button>
              <button type="button" className="bp-btn" onClick={() => fileRef.current?.click()}>[ {t('IMPORT JSON', 'JSON आयात')} ]</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={event => importData(event.target.files?.[0])} />
              <button type="button" className={`bp-btn ${clearArmed ? 'bp-btn--solid' : ''}`} onClick={clearNotes} disabled={!notes.length} aria-label={clearArmed ? t('Clear all local notes now', 'सभी स्थानीय नोट अभी साफ़ करें') : t('Clear all local notes', 'सभी स्थानीय नोट साफ़ करें')}>[ {clearArmed ? t('CONFIRM CLEAR', 'साफ़ करने की पुष्टि') : t('CLEAR', 'साफ़ करें')} ]</button>
            </div>
            {pendingImport && (
              <div className="bp-playground__confirm" role="alert">
                <p>{t(`Replace ${notes.length} local note${notes.length === 1 ? '' : 's'} with ${pendingImport.length} imported note${pendingImport.length === 1 ? '' : 's'}?`, `${notes.length} स्थानीय नोट को ${pendingImport.length} आयातित नोट से बदलें?`)}</p>
                <div className="bp-playground__actions">
                  <button type="button" className="bp-btn bp-btn--solid" onClick={confirmImport}>{t('REPLACE NOTES', 'नोट बदलें')}</button>
                  <button type="button" className="bp-btn" onClick={() => setPendingImport(null)}>{t('CANCEL', 'रद्द करें')}</button>
                </div>
              </div>
            )}
            {message && <p className="bp-playground__message" role="status">{message}</p>}
          </div>

          <div className="bp-playground__list">
            <p className="bp-eyebrow">{t('LOCAL NOTES', 'स्थानीय नोट्स')} · {notes.length}</p>
            {notes.length === 0 && <p className="bp-playground__empty">{t('No notes yet. Add one and export it.', 'अभी कोई नोट नहीं। एक जोड़ें और निर्यात करें।')}</p>}
            {notes.map(note => (
              <div key={note.id} className="bp-playground__note">
                <span>{note.text}</span>
                <button type="button" onClick={() => removeNote(note.id)} aria-label={`${t('Remove note', 'नोट हटाएँ')}: ${note.text.slice(0, 60)}`}>✕</button>
              </div>
            ))}
          </div>
        </div>

        <p className="suite-checkout-note">{t('This playground uses localStorage for convenience, not encryption. The real apps use their own local databases and encrypted backups.', 'यह प्लेग्राउंड सुविधा के लिए localStorage इस्तेमाल करता है, एन्क्रिप्शन के लिए नहीं। असली ऐप अपने स्थानीय डेटाबेस और एन्क्रिप्टेड बैकअप इस्तेमाल करते हैं।')}</p>
      </div>
    </section>
  )
}
