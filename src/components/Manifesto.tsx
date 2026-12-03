import { useLanguage } from '../i18n'

const POINTS = [
  { n: '01', title: 'Ownership', body: 'Your data is a file on your disk. Not a row in someone else’s database, not a license you rent monthly.' },
  { n: '02', title: 'Speed', body: 'Computation happens where the data lives. No network roundtrip between you and your own information.' },
  { n: '03', title: 'Offline resilience', body: 'The network is optional. Every CensorisLabs tool works in airplane mode, on a low-end phone, without an account.' },
  { n: '04', title: 'Permanence', body: 'Software that does not phone home does not break when a server shuts down. Your tools outlive their vendors.' },
]

export default function Manifesto() {
  const { t } = useLanguage()
  return (
    <section className="bp-section" id="manifesto" aria-labelledby="manifesto-title">
      <div className="container">
        <p className="bp-eyebrow">{t('THE LOCAL-FIRST MANIFESTO', 'लोकल-फ़र्स्ट घोषणापत्र')}</p>
        <h2 className="bp-title bp-title--sm" id="manifesto-title">{t('Why we build this way.', 'हम ऐसा क्यों बनाते हैं।')}</h2>
        <div className="bp-manifesto">
          {POINTS.map((p) => (
            <article key={p.n} className="bp-manifesto__row">
              <span className="bp-manifesto__num">{p.n}</span>
              <div>
                <h3 className="bp-manifesto__title">{p.title}</h3>
                <p className="bp-manifesto__body">{p.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
