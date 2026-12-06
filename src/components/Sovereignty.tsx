import { useLanguage } from '../i18n'

const PRINCIPLES = [
  {
    numeral: 'I',
    title: 'Zero cloud lock-in',
    titleHi: 'क्लाउड में कोई बंधन नहीं',
    body: 'Your financial and developer data remains on your physical silicon. Exports are open formats, backups are encrypted by you, and no subscription gates access to your own records.',
    bodyHi: 'आपका वित्तीय और डेवलपर डेटा आपके अपने हार्डवेयर पर रहता है। निर्यात खुले फ़ॉर्मैट में हैं, बैकअप आप खुद एन्क्रिप्ट करते हैं, और कोई सदस्यता आपके अपने रिकॉर्ड तक पहुँच को रोकती नहीं।',
  },
  {
    numeral: 'II',
    title: 'Zero telemetry',
    titleHi: 'शून्य टेलीमेट्री',
    body: 'No tracking, no user profiling, no remote telemetry pings. The software does not phone home, because there is no home to phone. What you do on your device stays on your device.',
    bodyHi: 'कोई ट्रैकिंग नहीं, कोई उपयोगकर्ता प्रोफ़ाइलिंग नहीं, कोई रिमोट टेलीमेट्री पिंग नहीं। सॉफ़्टवेयर घर फ़ोन नहीं करता, क्योंकि फ़ोन करने के लिए कोई घर ही नहीं। आपके डिवाइस पर जो होता है वह वहीं रहता है।',
  },
  {
    numeral: 'III',
    title: 'Immutable infrastructure',
    titleHi: 'अपरिवर्तनीय ढाँचा',
    body: 'Git-based local workflows with offline capability. Your history is auditable, your working copy is yours, and no vendor can rewrite or revoke it from a distant server.',
    bodyHi: 'ऑफ़लाइन क्षमता के साथ Git-आधारित लोकल वर्कफ़्लो। आपका इतिहास जाँचने योग्य है, आपकी वर्किंग कॉपी आपकी है, और कोई विक्रेता दूर के सर्वर से उसे बदल या रद्द नहीं कर सकता।',
  },
]

export default function Sovereignty() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
  return (
    <section className="section" id="sovereignty" aria-labelledby="sovereignty-title">
      <div className="container">
        <p className="eyebrow">{t('Sovereignty manifesto', 'संप्रभुता घोषणापत्र')}</p>
        <h2 className="section-title" id="sovereignty-title">
          {t('Three principles, held without exception', 'तीन सिद्धांत, बिना अपवाद के')}
        </h2>
        <p className="section-lede">
          {t('These are not marketing pillars that soften under pressure. They are engineering constraints that shape every architectural decision we make.', 'ये ऐसे मार्केटिंग स्तंभ नहीं हैं जो दबाव में नरम पड़ जाएँ। ये इंजीनियरिंग बाधाएँ हैं जो हमारे हर आर्किटेक्चर फ़ैसले को आकार देती हैं।')}
        </p>

        <div className="sovereignty__grid">
          {PRINCIPLES.map((principle) => (
            <article className="principle" key={principle.numeral}>
              <span className="principle__numeral" aria-hidden="true">
                {principle.numeral}
              </span>
              <h3>{showHi ? principle.titleHi : principle.title}</h3>
              <p>{showHi ? principle.bodyHi : principle.body}</p>
            </article>
          ))}
        </div>

        <div className="sovereignty__seal">
          {t('No account · No beacon · No landlord', 'कोई खाता नहीं · कोई बीकन नहीं · कोई मकानमालिक नहीं')}
        </div>
      </div>
    </section>
  )
}
