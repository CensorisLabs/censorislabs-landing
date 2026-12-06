import { useEffect, useState } from 'react'

import { useLanguage } from '../i18n'

const ITEMS = [
  { id: 'integrity', label: 'Release checksums and changelogs', hiLabel: 'रिलीज़ चेकसम और चेंजलॉग', note: 'Verify every installer before running it.', hiNote: 'चलाने से पहले हर इंस्टॉलर सत्यापित करें।' },
  { id: 'demos', label: 'More in-browser app demos', hiLabel: 'ब्राउज़र में और ऐप डेमो', note: 'Try AbsoluteCal, PC Part Picker and Home Energy without installing.', hiNote: 'AbsoluteCal, PC Part Picker और Home Energy बिना इंस्टॉल आज़माएँ।' },
  { id: 'pwa', label: 'Full offline app shell', hiLabel: 'पूरा ऑफ़लाइन ऐप शेल', note: 'Install the site and keep browsing with no network.', hiNote: 'साइट इंस्टॉल करें और बिना नेटवर्क ब्राउज़ करें।' },
  { id: 'compare', label: 'More honest comparison pages', hiLabel: 'और ईमानदार तुलना पेज', note: 'Name the cloud advantages instead of hiding them.', hiNote: 'क्लाउड के फ़ायदे छिपाने के बजाय बताएँ।' },
  { id: 'import', label: 'One-click importers from cloud apps', hiLabel: 'क्लाउड ऐप्स से एक-क्लिक आयातक', note: 'Bring your data over without manual CSV work.', hiNote: 'मैन्युअल CSV काम के बिना डेटा लाएँ।' },
]

type Votes = Record<string, number>

export default function Roadmap() {
  const { lang, t } = useLanguage()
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
  const hasVotes = Object.values(votes).some(Boolean)

  return (
    <section className="section suite-page" aria-labelledby="roadmap-title">
      <div className="container">
        <a className="suite-back" href="#top">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{t('ROADMAP · LOCAL VOTES ONLY', 'रोडमैप · सिर्फ़ स्थानीय वोट')}</p>
        <h1 className="suite-page-title" id="roadmap-title">{t('What should get built next?', 'आगे क्या बनना चाहिए?')}</h1>
        <p className="suite-lede">{t('Votes are stored in this browser only. There is no account, no server tally, and no pretence that six votes are a statistically meaningful poll.', 'वोट सिर्फ़ इस ब्राउज़र में रहते हैं। कोई खाता नहीं, कोई सर्वर गिनती नहीं, और यह दिखावा नहीं कि छह वोट सांख्यिकीय रूप से सार्थक सर्वे हैं।')}</p>

        <div className="bp-roadmap">
          {sorted.map(item => {
            const voted = Boolean(votes[item.id])
            return (
              <article className={`bp-roadmap__item ${voted ? 'bp-roadmap__item--voted' : ''}`} key={item.id}>
                <div>
                  <h2>{lang === 'hi' ? item.hiLabel : item.label}</h2>
                  <p>{lang === 'hi' ? item.hiNote : item.note}</p>
                </div>
                <button type="button" className="bp-roadmap__vote" aria-pressed={voted} onClick={() => vote(item.id)}>
                  <span aria-hidden="true">{voted ? '▲' : '△'}</span> {voted ? t('VOTED', 'वोट दिया') : t('VOTE', 'वोट')}
                </button>
              </article>
            )
          })}
        </div>

        {hasVotes && (
          <div className="bp-note__foot">
            <button type="button" className="bp-btn" onClick={() => setVotes({})}>{t('CLEAR MY VOTES', 'मेरे वोट साफ़ करें')}</button>
          </div>
        )}
        <p className="suite-checkout-note">{t('This page is a lightweight signal, not a binding plan. Local votes do not reach the maintainers unless you send them.', 'यह पेज हल्का संकेत है, बाध्यकारी योजना नहीं। स्थानीय वोट तब तक मेंटेनर तक नहीं पहुँचते जब तक आप उन्हें भेजें नहीं।')}</p>
      </div>
    </section>
  )
}
