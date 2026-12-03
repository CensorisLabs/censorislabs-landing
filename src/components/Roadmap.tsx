import { useEffect, useState } from 'react'

const ITEMS = [
  { id: 'integrity', label: 'Release checksums and changelogs', note: 'Verify every installer before running it.' },
  { id: 'demos', label: 'More in-browser app demos', note: 'Try AbsoluteCal, PC Part Picker and Home Energy without installing.' },
  { id: 'pwa', label: 'Full offline app shell', note: 'Install the site and keep browsing with no network.' },
  { id: 'compare', label: 'More honest comparison pages', note: 'Name the cloud advantages instead of hiding them.' },
  { id: 'hindi', label: 'Complete Hindi translation', note: 'Body copy, not just navigation and app descriptions.' },
  { id: 'import', label: 'One-click importers from cloud apps', note: 'Bring your data over without manual CSV work.' },
]

type Votes = Record<string, number>

export default function Roadmap() {
  const [votes, setVotes] = useState<Votes>(() => {
    try { return JSON.parse(localStorage.getItem('censorislabs-roadmap-votes') || '{}') as Votes } catch { return {} }
  })

  useEffect(() => {
    localStorage.setItem('censorislabs-roadmap-votes', JSON.stringify(votes))
  }, [votes])

  const vote = (id: string) => {
    setVotes(current => ({ ...current, [id]: current[id] ? 0 : 1 }))
  }

  const sorted = [...ITEMS].sort((a, b) => (votes[b.id] || 0) - (votes[a.id] || 0))

  return (
    <section className="section suite-page" aria-labelledby="roadmap-title">
      <div className="container">
        <a className="suite-back" href="#top">← Home</a>
        <p className="eyebrow">ROADMAP · LOCAL VOTES ONLY</p>
        <h1 className="suite-page-title" id="roadmap-title">What should get built next?</h1>
        <p className="suite-lede">Votes are stored in this browser only. There is no account, no server tally, and no pretence that six votes are a statistically meaningful poll.</p>

        <div className="bp-roadmap">
          {sorted.map(item => {
            const voted = Boolean(votes[item.id])
            return (
              <article className={`bp-roadmap__item ${voted ? 'bp-roadmap__item--voted' : ''}`} key={item.id}>
                <div>
                  <h2>{item.label}</h2>
                  <p>{item.note}</p>
                </div>
                <button type="button" className="bp-roadmap__vote" aria-pressed={voted} onClick={() => vote(item.id)}>
                  <span aria-hidden="true">{voted ? '▲' : '△'}</span> {voted ? 'VOTED' : 'VOTE'}
                </button>
              </article>
            )
          })}
        </div>

        <p className="suite-checkout-note">This page is a lightweight signal, not a binding plan. Local votes do not reach the maintainers unless you send them.</p>
      </div>
    </section>
  )
}
