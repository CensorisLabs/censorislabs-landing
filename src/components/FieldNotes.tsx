import { NOTES } from '../data/notes'

export default function FieldNotes({ slug }: { slug?: string }) {
  const note = NOTES.find(item => item.slug === slug)
  if (note) {
    return (
      <section className="section suite-page" aria-labelledby="note-title">
        <div className="container">
          <a className="suite-back" href="#/notes">← All field notes</a>
          <p className="eyebrow">FIELD NOTE · {note.date}</p>
          <h1 className="suite-page-title" id="note-title">{note.title}</h1>
          <p className="suite-lede">{note.summary}</p>
          <div className="bp-note__body">
            {note.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <div className="bp-note__foot">
            <a className="bp-btn" href="/feed.xml">RSS FEED ↗</a>
            <a className="bp-btn" href="#/notes">MORE NOTES</a>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="section suite-directory" aria-labelledby="notes-title">
      <div className="container">
        <p className="eyebrow">FIELD NOTES · BUILD LOG</p>
        <h1 className="suite-page-title" id="notes-title">Notes from the quiet stack.</h1>
        <p className="suite-lede">Release decisions, local-first trade-offs, and what changed. No account, no comments, no tracking. An RSS feed is available.</p>
        <div className="bp-notes">
          {NOTES.map(item => (
            <article className="bp-note" key={item.slug}>
              <p className="bp-note__date">{item.date}</p>
              <h2><a href={`#/notes/${item.slug}`}>{item.title}</a></h2>
              <p>{item.summary}</p>
              <a className="suite-card__link" href={`#/notes/${item.slug}`}>Read note <span aria-hidden="true">↗</span></a>
            </article>
          ))}
        </div>
        <p className="suite-checkout-note">Prefer a reader? Subscribe to <a className="bp-link" href="/feed.xml">/feed.xml</a>.</p>
      </div>
    </section>
  )
}
