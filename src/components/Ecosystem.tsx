import { useLanguage } from '../i18n'

const GH = 'https://github.com/censorislabs'

export default function Ecosystem() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
  return (
    <section className="section" id="ecosystem" aria-labelledby="ecosystem-title">
      <div className="container">
        <div className="ecosystem__head">
          <div>
            <p className="eyebrow">{t('The ecosystem', 'पारिस्थितिकी')}</p>
            <h2 className="section-title" id="ecosystem-title">
              {t('One suite, one doctrine', 'एक सूट, एक सिद्धांत')}
            </h2>
          </div>
          <p className="section-lede">
            {t('Every CensorisLabs product shares the same rule: computation happens on your hardware, storage belongs to you, and the network is optional. No accounts, no shadow profiles, no rented intelligence.', 'CensorisLabs का हर उत्पाद एक ही नियम मानता है: गणना आपके हार्डवेयर पर होती है, स्टोरेज आपका है, और नेटवर्क वैकल्पिक है। कोई खाता नहीं, कोई छाया प्रोफ़ाइल नहीं, कोई किराए की बुद्धिमत्ता नहीं।')}
          </p>
        </div>

        <div className="product-grid">
          <article className="product">
            <div className="product__head">
              <div>
                <h3 className="product__name">{t('Twelve quiet tools', 'बारह शांत औज़ार')}</h3>
                <p className="product__kind">{t('Finance, health, reading, hardware, news, games', 'वित्त, स्वास्थ्य, पठन, हार्डवेयर, समाचार, गेम')}</p>
              </div>
              <span className="product__badge">{t('12 APPS', '12 ऐप')}</span>
            </div>
            <p className="product__desc">
              {t('A local-first suite for everyday work: money and tax, meals and movement, books and highlights, PC builds, banking briefs, conflict reporting, streaming discovery, and an offline arcade. Every feature is free.', 'रोज़मर्रा के काम के लिए लोकल-फ़र्स्ट सूट: पैसा और कर, भोजन और गतिविधि, किताबें और हाइलाइट्स, PC बिल्ड, बैंकिंग ब्रीफ़, संघर्ष रिपोर्टिंग, स्ट्रीमिंग खोज और ऑफ़लाइन आर्केड। हर सुविधा मुफ़्त है।')}
            </p>
            <div className="product__actions">
              <a className="btn btn--outline" href="#/apps">{t('Browse the suite', 'सूट देखें')}</a>
            </div>
          </article>

          <article className="product">
            <div className="product__head">
              <div>
                <h3 className="product__name">{t('Only real installers', 'सिर्फ़ असली इंस्टॉलर')}</h3>
                <p className="product__kind">{t('Published assets, not placeholders', 'प्रकाशित एसेट, प्लेसहोल्डर नहीं')}</p>
              </div>
              <span className="product__badge">{t('VERIFIED', 'सत्यापित')}</span>
            </div>
            <p className="product__desc">
              {t('Download buttons appear only when a matching GitHub release asset exists and is under the size limit. A missing build is shown as missing, never as a dead button that pretends to work.', 'डाउनलोड बटन तभी दिखते हैं जब मिलता GitHub रिलीज़ एसेट मौजूद हो और आकार सीमा में हो। जो बिल्ड नहीं है वह अनुपलब्ध दिखता है, काम करने का दिखावा करने वाला मृत बटन नहीं।')}
            </p>
            <div className="product__actions">
              <a className="btn btn--outline" href="#/status">{t('Release status', 'रिलीज़ स्थिति')}</a>
              <a className="btn btn--ghost" href="#/matrix">{t('Install matrix', 'इंस्टॉल मैट्रिक्स')}</a>
            </div>
          </article>

          <article className="product">
            <div className="product__head">
              <div>
                <h3 className="product__name">{t('Source you can inspect', 'सोर्स जो आप देख सकते हैं')}</h3>
                <p className="product__kind">{t('Public repository, open formats', 'सार्वजनिक रिपॉज़िटरी, खुले फ़ॉर्मैट')}</p>
              </div>
              <span className="product__badge">{showHi ? 'खुला' : 'OPEN'}</span>
            </div>
            <p className="product__desc">
              {t('The site and release pipeline live in a public GitHub repository. Your data leaves through JSON, CSV, or an encrypted backup you start yourself — not through a vendor export queue.', 'साइट और रिलीज़ पाइपलाइन सार्वजनिक GitHub रिपॉज़िटरी में हैं। आपका डेटा JSON, CSV या आपके खुद शुरू किए एन्क्रिप्टेड बैकअप से निकलता है — विक्रेता की निर्यात कतार से नहीं।')}
            </p>
            <div className="product__actions">
              <a className="btn btn--ghost" href={GH} target="_blank" rel="noreferrer noopener">{t('Open GitHub', 'GitHub खोलें')} ↗</a>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
