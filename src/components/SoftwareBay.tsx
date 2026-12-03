import { PRODUCTS } from '../data/products'
import { useLanguage } from '../i18n'

export default function SoftwareBay() {
  const { t } = useLanguage()
  return (
    <section className="bp-section" id="software" aria-labelledby="software-title">
      <div className="container">
        <p className="bp-eyebrow">{t('SOFTWARE BAY · RELEASES INDEX', 'सॉफ़्टवेयर बे · रिलीज़ इंडेक्स')}</p>
        <h2 className="bp-title bp-title--sm" id="software-title">{t('CensorisLabs product schedule.', 'CensorisLabs उत्पाद सूची।')}</h2>
        <div className="bp-table-wrap">
          <table className="bp-table" aria-label="CensorisLabs software schedule">
            <caption className="sr-only">Product schedule with operating systems, local footprint, and status</caption>
            <thead>
              <tr>
                <th>PRODUCT</th>
                <th>KIND</th>
                <th>OS</th>
                <th>LOCAL FOOTPRINT</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.id}>
                  <td className="bp-table__name">{p.name}</td>
                  <td>{p.kind}</td>
                  <td>{p.id === 'reading-tracker' ? 'WEB · ANDROID' : 'WINDOWS · ANDROID'}</td>
                  <td>ON-DEVICE</td>
                  <td>{p.freeOnly ? 'FREE · ALL FEATURES' : 'FREE + PRO'}</td>
                  <td>
                    <a className="bp-link bp-link--sm" href={`#/apps/${p.id}`}>
                      INSPECT ↗
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
