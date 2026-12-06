import { useLanguage } from '../i18n'

const POINTS = [
  {
    n: '01',
    title: 'Ownership',
    titleHi: 'स्वामित्व',
    body: 'Your data is a file on your disk. Not a row in someone else’s database, not a license you rent monthly.',
    bodyHi: 'आपका डेटा आपकी डिस्क पर एक फ़ाइल है। किसी और के डेटाबेस की पंक्ति नहीं, और न ही हर महीने किराए पर लिया गया लाइसेंस।',
  },
  {
    n: '02',
    title: 'Speed',
    titleHi: 'गति',
    body: 'Computation happens where the data lives. No network roundtrip between you and your own information.',
    bodyHi: 'गणना वहीं होती है जहाँ डेटा रहता है। आपके और आपकी अपनी जानकारी के बीच कोई नेटवर्क चक्कर नहीं।',
  },
  {
    n: '03',
    title: 'Offline resilience',
    titleHi: 'ऑफ़लाइन मज़बूती',
    body: 'The network is optional. Every CensorisLabs tool works in airplane mode, on a low-end phone, without an account.',
    bodyHi: 'नेटवर्क ज़रूरी नहीं। CensorisLabs का हर औज़ार एयरप्लेन मोड में, कम क्षमता वाले फ़ोन पर, बिना खाते के चलता है।',
  },
  {
    n: '04',
    title: 'Permanence',
    titleHi: 'स्थायित्व',
    body: 'Software that does not phone home does not break when a server shuts down. Your tools outlive their vendors.',
    bodyHi: 'जो सॉफ़्टवेयर घर फ़ोन नहीं करता, वह सर्वर बंद होने पर नहीं टूटता। आपके औज़ार अपने विक्रेताओं से ज़्यादा जीते हैं।',
  },
]

export default function Manifesto() {
  const { lang, t } = useLanguage()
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
                <h3 className="bp-manifesto__title">{lang === 'hi' ? p.titleHi : p.title}</h3>
                <p className="bp-manifesto__body">{lang === 'hi' ? p.bodyHi : p.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
