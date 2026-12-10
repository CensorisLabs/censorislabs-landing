import { useState } from 'react'

import { ERAS } from '../data/eras'
import { useLanguage } from '../i18n'
import './eras.css'

export default function Eras() {
  const { t } = useLanguage()
  const [eraId, setEraId] = useState(ERAS[0].id)
  const era = ERAS.find(item => item.id === eraId) ?? ERAS[0]

  return (
    <section className="section suite-page" aria-labelledby="eras-title">
      <div className="container">
        <a className="suite-back" href="/">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{t('ON SCREEN · PICK AN ERA', 'स्क्रीन पर · एक युग चुनें')}</p>
        <h1 className="suite-page-title" id="eras-title">{t('What was it like back then?', 'तब कैसा था?')}</h1>
        <p className="suite-lede">
          {t(
            'Choose an era and see films and shows set in it. This is a hand-picked list, not a history course. Every title is a story first.',
            'एक युग चुनें और उसमें बनी फ़िल्में और शो देखें। यह हाथ से चुनी सूची है, इतिहास का पाठ्यक्रम नहीं। हर टाइटल पहले एक कहानी है।',
          )}
        </p>

        <div className="eras-picker">
          <p className="eras-picker__label">{t('Choose an era', 'युग चुनें')}</p>
          <div className="eras-chips" role="group" aria-label={t('Eras', 'युग')}>
            {ERAS.map(item => (
              <button
                type="button"
                key={item.id}
                className="eras-chip"
                aria-pressed={item.id === era.id}
                aria-controls="era-results"
                onClick={() => setEraId(item.id)}
              >
                {item.name}
                <span>{item.span}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="eras-results" id="era-results" aria-live="polite">
          <div className="eras-era-head">
            <div>
              <h2>{era.name}</h2>
              <p>{era.blurb}</p>
            </div>
            <span className="eras-count">
              {era.titles.length} {t('titles', 'टाइटल')} · {era.span}
            </span>
          </div>

          <div className="eras-grid">
            {era.titles.map(item => (
              <article className="eras-card" key={item.title}>
                <div className="eras-card__top">
                  <span className="eras-card__kind">{item.kind === 'Film' ? t('FILM', 'फ़िल्म') : t('SERIES', 'सीरीज़')}</span>
                  <span className="eras-card__year">{item.year}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.note}</p>
              </article>
            ))}
          </div>
        </div>

        <p className="eras-foot">
          {t(
            'No links and no tracking. A title can leave a streaming service, so check your region before you search. Prefer a history book? Start with the era, not the film.',
            'कोई लिंक नहीं और कोई ट्रैकिंग नहीं। टाइटल स्ट्रीमिंग से हट सकता है, इसलिए खोजने से पहले अपना क्षेत्र देखें। इतिहास की किताब बेहतर है? फ़िल्म से नहीं, युग से शुरू करें।',
          )}
        </p>
      </div>
    </section>
  )
}
