import { useLanguage } from '../i18n'
import ShareButton from './ShareButton'
import { COMPARISONS, type Comparison } from '../data/comparisons'

function ComparisonPage({ comparison }: { comparison: Comparison }) {
  const { lang, t } = useLanguage()
  const copy = lang === 'hi' ? comparison.hi : comparison
  return (
    <section className="section suite-page" aria-labelledby="compare-title">
      <div className="container">
        <a className="suite-back" href="#/compare">← {t('All comparisons', 'सभी तुलनाएँ')}</a>
        <p className="eyebrow">{t('HONEST COMPARISON · NO STRAW MEN', 'ईमानदार तुलना · कोई बनावटी विरोधी नहीं')}</p>
        <h1 className="suite-page-title" id="compare-title">{copy.title}</h1>
        <p className="suite-lede">{copy.lede}</p>
        <div className="bp-table-wrap">
          <table className="bp-table" aria-label={`${copy.title} ${t('comparison', 'तुलना')}`}>
            <thead><tr><th>{t('CRITERION', 'मानदंड')}</th><th>{t('LOCAL-FIRST', 'लोकल-फ़र्स्ट')}</th><th>{t('CLOUD APP', 'क्लाउड ऐप')}</th><th>{t('EDGE', 'बढ़त')}</th></tr></thead>
            <tbody>
              {copy.rows.map(row => (
                <tr key={row.criterion}>
                  <td className="bp-table__name">{row.criterion}</td>
                  <td>{row.local}</td>
                  <td>{row.cloud}</td>
                  <td>{row.edge === 'local' ? t('LOCAL', 'लोकल') : row.edge === 'cloud' ? t('CLOUD', 'क्लाउड') : t('TIE', 'बराबर')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bp-compare__verdict">
          <p className="bp-eyebrow">{t('WHERE THE CLOUD WINS', 'क्लाउड कहाँ जीतता है')}</p>
          <p>{copy.cloudEdge}</p>
          <a className="bp-btn" href={`#/apps/${comparison.appId}`}>{t('VIEW', 'देखें')} {comparison.app.toUpperCase()} ↗</a>
          <ShareButton title={copy.title} label={t('SHARE COMPARISON', 'तुलना साझा करें')} />
        </div>
      </div>
    </section>
  )
}

export default function Compare({ slug }: { slug?: string }) {
  const { lang, t } = useLanguage()
  const selected = COMPARISONS.find(item => item.slug === slug)
  if (selected) return <ComparisonPage comparison={selected} />
  return (
    <section className="section suite-directory" aria-labelledby="compare-index-title">
      <div className="container">
        <p className="eyebrow">{t('COMPARISONS · CLOUD VS LOCAL', 'तुलनाएँ · क्लाउड बनाम लोकल')}</p>
        <h1 className="suite-page-title" id="compare-index-title">{t('What you gain. What you give up.', 'क्या मिलता है। क्या छोड़ना पड़ता है।')}</h1>
        <p className="suite-lede">{t('Local-first is not automatically better at everything. These pages name the trade-offs, including where a cloud app genuinely wins.', 'लोकल-फ़र्स्ट हर चीज़ में अपने-आप बेहतर नहीं है। ये पेज सौदे साफ़ बताते हैं, जिनमें वे जगहें भी हैं जहाँ क्लाउड ऐप सचमुच जीतता है।')}</p>
        <div className="suite-grid" style={{ marginTop: 34 }}>
          {COMPARISONS.map(item => {
            const copy = lang === 'hi' ? item.hi : item
            return (
              <article className="suite-card" key={item.slug}>
                <div className="suite-card__top"><span className="suite-card__kind">{item.app}</span><span className="suite-card__badge">{t('TRADE-OFFS', 'सौदे')}</span></div>
                <h3>{copy.title}</h3>
                <p>{copy.lede}</p>
                <a className="suite-card__link" href={`#/compare/${item.slug}`}>{t('Read comparison', 'तुलना पढ़ें')} <span aria-hidden="true">↗</span></a>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
