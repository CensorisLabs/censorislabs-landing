import { PRODUCTS } from '../data/products'
import { useLanguage } from '../i18n'

export default function SoftwareBay() {
  const { lang, t } = useLanguage()
  return (
    <section className="bp-section" id="software" aria-labelledby="software-title">
      <div className="container">
        <p className="bp-eyebrow">{t('SOFTWARE BAY · RELEASES INDEX', 'सॉफ़्टवेयर बे · रिलीज़ इंडेक्स')}</p>
        <h2 className="bp-title bp-title--sm" id="software-title">{t('CensorisLabs product schedule.', 'CensorisLabs उत्पाद सूची।')}</h2>
        <div className="bp-table-wrap">
          <table className="bp-table" aria-label={t('CensorisLabs software schedule', 'CensorisLabs सॉफ़्टवेयर सूची')}>
            <caption className="sr-only">{t('Product schedule with operating systems, local footprint, and status', 'ऑपरेटिंग सिस्टम, लोकल फ़ुटप्रिंट और स्थिति के साथ उत्पाद सूची')}</caption>
            <thead>
              <tr>
                <th>{t('PRODUCT', 'उत्पाद')}</th>
                <th>{t('KIND', 'प्रकार')}</th>
                <th>OS</th>
                <th>{t('LOCAL FOOTPRINT', 'लोकल फ़ुटप्रिंट')}</th>
                <th>{t('STATUS', 'स्थिति')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {PRODUCTS.map((p) => (
                <tr key={p.id}>
                  <td className="bp-table__name">{p.name}</td>
                  <td>{lang === 'hi' && p.kindHi ? p.kindHi : p.kind}</td>
                  <td>{p.id === 'reading-tracker' ? t('WEB · ANDROID', 'वेब · एंड्रॉइड') : t('WINDOWS · ANDROID', 'विंडोज़ · एंड्रॉइड')}</td>
                  <td>{t('ON-DEVICE', 'डिवाइस पर')}</td>
                  <td>{p.freeOnly ? t('FREE · ALL FEATURES', 'मुफ़्त · सभी सुविधाएँ') : 'FREE + PRO'}</td>
                  <td>
                    <a className="bp-link bp-link--sm" href={`#/apps/${p.id}`}>
                      {t('INSPECT', 'देखें')} ↗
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
