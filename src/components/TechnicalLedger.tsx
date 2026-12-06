import { useLanguage } from '../i18n'

const ROWS = [
  {
    label: 'Storage',
    labelHi: 'स्टोरेज',
    value: 'Encrypted on-device SQLite, JSON, and file storage',
    valueHi: 'डिवाइस पर एन्क्रिप्टेड SQLite, JSON और फ़ाइल स्टोरेज',
  },
  {
    label: 'Network requirement',
    labelHi: 'नेटवर्क की ज़रूरत',
    value: 'None for core use; optional links load only when you open them',
    valueHi: 'मुख्य उपयोग के लिए नहीं; वैकल्पिक लिंक सिर्फ़ खोलने पर लोड होते हैं',
  },
  {
    label: 'Telemetry',
    labelHi: 'टेलीमेट्री',
    value: 'Zero. No SDKs, no analytics, no pings.',
    valueHi: 'शून्य। कोई SDK, एनालिटिक्स या पिंग नहीं।',
  },
  {
    label: 'Accounts',
    labelHi: 'खाते',
    value: 'Not required anywhere.',
    valueHi: 'कहीं ज़रूरी नहीं।',
  },
  {
    label: 'Sync model',
    labelHi: 'सिंक मॉडल',
    value: 'Local files, JSON/CSV export, and encrypted backup; sync is optional',
    valueHi: 'लोकल फ़ाइलें, JSON/CSV निर्यात और एन्क्रिप्टेड बैकअप; सिंक वैकल्पिक',
  },
  {
    label: 'Platforms',
    labelHi: 'प्लेटफ़ॉर्म',
    value: 'Windows, Android, and browser-only tools',
    valueHi: 'विंडोज़, एंड्रॉइड और सिर्फ़ ब्राउज़र वाले औज़ार',
  },
  {
    label: 'Languages',
    labelHi: 'भाषाएँ',
    value: 'Site interface in English and Hindi; individual apps may ship more',
    valueHi: 'साइट का इंटरफ़ेस अंग्रेज़ी और हिंदी में; कुछ ऐप और भाषाएँ दे सकते हैं',
  },
  {
    label: 'Data portability',
    labelHi: 'डेटा पोर्टेबिलिटी',
    value: 'JSON and CSV exports, plus human-readable files — never trapped',
    valueHi: 'JSON और CSV निर्यात, साथ में पढ़ने योग्य फ़ाइलें — कभी फँसा नहीं',
  },
  {
    label: 'License posture',
    labelHi: 'लाइसेंस रुख',
    value: 'Public source repository, permissive dependencies, no trackers',
    valueHi: 'सार्वजनिक सोर्स रिपॉज़िटरी, अनुमतिदायक निर्भरताएँ, कोई ट्रैकर नहीं',
  },
]

export default function TechnicalLedger() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
  return (
    <section className="section" id="products" aria-labelledby="products-title">
      <div className="container">
        <p className="eyebrow">{t('Product matrix', 'उत्पाद मैट्रिक्स')}</p>
        <h2 className="section-title" id="products-title">
          {t('The technical ledger', 'तकनीकी बहीखाता')}
        </h2>
        <p className="section-lede">
          {t('Plain specifications, no marketing arithmetic. Every product is engineered to run with the network unplugged and the data on your own silicon.', 'सीधे-सादे स्पेसिफ़िकेशन, कोई मार्केटिंग गणित नहीं। हर उत्पाद नेटवर्क बंद रहने पर और डेटा आपके अपने हार्डवेयर पर चलने के लिए बनाया गया है।')}
        </p>

        <div className="ledger-wrap">
          <table className="ledger">
            <caption>{t('CensorisLabs · specification ledger', 'CensorisLabs · स्पेसिफ़िकेशन बहीखाता')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Attribute', 'विशेषता')}</th>
                <th scope="col">{t('Suite posture', 'सूट की स्थिति')}</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{showHi ? row.labelHi : row.label}</th>
                  <td>{showHi ? row.valueHi : row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
