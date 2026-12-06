import { NOTES } from '../data/notes'
import { useLanguage } from '../i18n'
import ShareButton from './ShareButton'

export default function FieldNotes({ slug }: { slug?: string }) {
  const { lang, t } = useLanguage()
  const note = NOTES.find(item => item.slug === slug)
  if (note) {
    const copy = lang === 'hi' && note.hi ? note.hi : note
    const index = NOTES.findIndex(item => item.slug === note.slug)
    const newer = index > 0 ? NOTES[index - 1] : undefined
    const older = index >= 0 && index < NOTES.length - 1 ? NOTES[index + 1] : undefined
    const words = copy.body.join(' ').trim().split(/\s+/).filter(Boolean).length
    const minutes = Math.max(1, Math.round(words / 200))
    const titleFor = (item: typeof note) => lang === 'hi' && item.hi ? item.hi.title : item.title
    return (
      <section className="section suite-page" aria-labelledby="note-title">
        <div className="container">
          <a className="suite-back" href="#/notes">← All field notes</a>
          <p className="eyebrow">{t('FIELD NOTE', 'फ़ील्ड नोट')} · {note.date} · {minutes} {t('MIN READ', 'मिनट पढ़ें')}</p>
          <h1 className="suite-page-title" id="note-title">{copy.title}</h1>
          <p className="suite-lede">{copy.summary}</p>
          <div className="bp-note__body">
            {copy.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <nav className="bp-note__foot" aria-label={t('More field notes', 'और फ़ील्ड नोट्स')}>
            {older && <a className="bp-btn" href={`#/notes/${older.slug}`}>← {t('OLDER', 'पुराना')} · {titleFor(older)}</a>}
            {newer && <a className="bp-btn" href={`#/notes/${newer.slug}`}>{t('NEWER', 'नया')} · {titleFor(newer)} →</a>}
          </nav>
          <div className="bp-note__foot">
            <a className="bp-btn" href="/feed.xml">{t('RSS FEED', 'RSS फ़ीड')} ↗</a>
            <a className="bp-btn" href="/releases.xml">{t('RELEASE FEED', 'रिलीज़ फ़ीड')} ↗</a>
            <a className="bp-btn" href="#/notes">{t('MORE NOTES', 'और नोट्स')}</a>
            <ShareButton title={copy.title} label={t('SHARE NOTE', 'नोट साझा करें')} />
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="section suite-directory" aria-labelledby="notes-title">
      <div className="container">
        <p className="eyebrow">{t('FIELD NOTES · BUILD LOG', 'फ़ील्ड नोट्स · बिल्ड लॉग')}</p>
        <h1 className="suite-page-title" id="notes-title">{t('Notes from the quiet stack.', 'शांत स्टैक से नोट्स।')}</h1>
        <p className="suite-lede">{t('Release decisions, local-first trade-offs, and what changed. No account, no comments, no tracking. An RSS feed is available.', 'रिलीज़ फ़ैसले, लोकल-फ़र्स्ट के सौदे, और क्या बदला। कोई खाता नहीं, टिप्पणियाँ नहीं, ट्रैकिंग नहीं। RSS फ़ीड उपलब्ध है।')}</p>
        <div className="bp-notes">
          {NOTES.map(item => {
            const copy = lang === 'hi' && item.hi ? item.hi : item
            return (
              <article className="bp-note" key={item.slug}>
                <p className="bp-note__date">{item.date}</p>
                <h2><a href={`#/notes/${item.slug}`}>{copy.title}</a></h2>
                <p>{copy.summary}</p>
                <a className="suite-card__link" href={`#/notes/${item.slug}`}>{t('Read note', 'नोट पढ़ें')} <span aria-hidden="true">↗</span></a>
              </article>
            )
          })}
        </div>
        <p className="suite-checkout-note">{t('Prefer a reader? Subscribe to', 'रीडर पसंद है? सब्सक्राइब करें')} <a className="bp-link" href="/feed.xml">/feed.xml</a>.</p>
      </div>
    </section>
  )
}
