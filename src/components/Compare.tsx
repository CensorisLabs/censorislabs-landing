import { useLanguage } from '../i18n'
import ShareButton from './ShareButton'

type Row = { criterion: string; local: string; cloud: string; edge?: 'local' | 'cloud' | 'tie' }
type Comparison = {
  slug: string
  title: string
  app: string
  appId: string
  lede: string
  rows: Row[]
  cloudEdge: string
  hi: { title: string; lede: string; rows: Row[]; cloudEdge: string }
}

const COMPARISONS: Comparison[] = [
  {
    slug: 'money',
    title: 'ArthaSetu vs a cloud budgeting app',
    app: 'ArthaSetu',
    appId: 'arthasetu',
    lede: 'Both track spending. The difference is who holds the ledger, who can read it, and what happens when the service changes its mind.',
    rows: [
      { criterion: 'Where the ledger lives', local: 'Encrypted file on your device', cloud: 'Vendor database', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes, fully', cloud: 'Usually read-only or not at all', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free, every feature', cloud: 'Subscription or feature tiers', edge: 'local' },
      { criterion: 'Export', local: 'JSON backup you control', cloud: 'Usually CSV, sometimes gated', edge: 'local' },
      { criterion: 'Live bank sync', local: 'Manual entry / import', cloud: 'Automatic aggregation', edge: 'cloud' },
      { criterion: 'Shared household budget', local: 'Export and share a file', cloud: 'Real-time multi-user access', edge: 'cloud' },
    ],
    cloudEdge: 'Cloud apps win on live bank aggregation and real-time shared budgets. If those are non-negotiable, use one — and export regularly.',
    hi: {
      title: 'ArthaSetu बनाम क्लाउड बजट ऐप',
      lede: 'दोनों खर्च ट्रैक करते हैं। फ़र्क़ यह है कि बहीखाता किसके पास है, कौन पढ़ सकता है, और सेवा अपना मन बदले तो क्या होता है।',
      rows: [
        { criterion: 'बहीखाता कहाँ रहता है', local: 'आपके डिवाइस पर एन्क्रिप्टेड फ़ाइल', cloud: 'विक्रेता का डेटाबेस', edge: 'local' },
        { criterion: 'ऑफ़लाइन चलता है', local: 'हाँ, पूरी तरह', cloud: 'आम तौर पर सिर्फ़ पढ़ने योग्य या बिल्कुल नहीं', edge: 'local' },
        { criterion: 'खाता ज़रूरी', local: 'नहीं', cloud: 'हाँ', edge: 'local' },
        { criterion: 'कीमत', local: 'मुफ़्त, हर सुविधा', cloud: 'सदस्यता या फ़ीचर टियर', edge: 'local' },
        { criterion: 'निर्यात', local: 'आपके नियंत्रण वाला JSON बैकअप', cloud: 'आम तौर पर CSV, कभी-कभी बंद', edge: 'local' },
        { criterion: 'लाइव बैंक सिंक', local: 'मैन्युअल एंट्री / आयात', cloud: 'स्वचालित एग्रीगेशन', edge: 'cloud' },
        { criterion: 'साझा घरेलू बजट', local: 'फ़ाइल निर्यात कर साझा करें', cloud: 'रीयल-टाइम बहु-उपयोगकर्ता पहुँच', edge: 'cloud' },
      ],
      cloudEdge: 'क्लाउड ऐप्स लाइव बैंक एग्रीगेशन और रीयल-टाइम साझा बजट में जीतते हैं। अगर ये अनिवार्य हैं, तो क्लाउड इस्तेमाल करें — और नियमित निर्यात करें।',
    },
  },
  {
    slug: 'health',
    title: 'AbsoluteCal vs a cloud fitness app',
    app: 'AbsoluteCal',
    appId: 'calorie-calculator',
    lede: 'Food, movement and sleep are some of the most sensitive logs a person keeps. Local-first changes who can mine them.',
    rows: [
      { criterion: 'Where logs live', local: 'On-device database', cloud: 'Vendor servers', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes, including GPS walks', cloud: 'Limited or none', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free, no Pro tier', cloud: 'Subscription for trends and coaching', edge: 'local' },
      { criterion: 'Health Connect import', local: 'Optional, read-only', cloud: 'Often required and two-way', edge: 'local' },
      { criterion: 'Social challenges', local: 'Not built in', cloud: 'Friends, leaderboards, coaching', edge: 'cloud' },
      { criterion: 'Cross-device sync', local: 'Manual backup and restore', cloud: 'Automatic', edge: 'cloud' },
    ],
    cloudEdge: 'Cloud apps win on social accountability and automatic multi-device sync. Local-first wins on privacy, price and offline use.',
    hi: {
      title: 'AbsoluteCal बनाम क्लाउड फ़िटनेस ऐप',
      lede: 'खाना, गतिविधि और नींद इंसान की सबसे संवेदनशील लॉग में हैं। लोकल-फ़र्स्ट बदलता है कि इन्हें कौन खनन कर सकता है।',
      rows: [
        { criterion: 'लॉग कहाँ रहते हैं', local: 'डिवाइस पर डेटाबेस', cloud: 'विक्रेता के सर्वर', edge: 'local' },
        { criterion: 'ऑफ़लाइन चलता है', local: 'हाँ, GPS वॉक सहित', cloud: 'सीमित या नहीं', edge: 'local' },
        { criterion: 'खाता ज़रूरी', local: 'नहीं', cloud: 'हाँ', edge: 'local' },
        { criterion: 'कीमत', local: 'मुफ़्त, कोई Pro टियर नहीं', cloud: 'ट्रेंड और कोचिंग के लिए सदस्यता', edge: 'local' },
        { criterion: 'Health Connect आयात', local: 'वैकल्पिक, सिर्फ़ पढ़ने योग्य', cloud: 'अक्सर ज़रूरी और दो-तरफ़ा', edge: 'local' },
        { criterion: 'सोशल चैलेंज', local: 'शामिल नहीं', cloud: 'दोस्त, लीडरबोर्ड, कोचिंग', edge: 'cloud' },
        { criterion: 'कई डिवाइस सिंक', local: 'मैन्युअल बैकअप और रिस्टोर', cloud: 'स्वचालित', edge: 'cloud' },
      ],
      cloudEdge: 'क्लाउड ऐप्स सामाजिक जवाबदेही और अपने-आप कई डिवाइस सिंक में जीतते हैं। लोकल-फ़र्स्ट निजता, कीमत और ऑफ़लाइन उपयोग में जीतता है।',
    },
  },
  {
    slug: 'reading',
    title: 'Reading Tracker vs a cloud reading app',
    app: 'Reading Tracker',
    appId: 'reading-tracker',
    lede: 'A reading history reveals interests, routines and attention. Keeping it local is a quiet but meaningful choice.',
    rows: [
      { criterion: 'Where the library lives', local: 'Browser or device storage', cloud: 'Vendor account', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes, installable', cloud: 'Usually cached only', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free, every feature', cloud: 'Subscription or ads', edge: 'local' },
      { criterion: 'Backups', local: 'Encrypted export you control', cloud: 'Managed, vendor-held', edge: 'tie' },
      { criterion: 'Recommendations', local: 'None', cloud: 'Personalised discovery', edge: 'cloud' },
      { criterion: 'Cross-device sync', local: 'Manual transfer', cloud: 'Automatic', edge: 'cloud' },
    ],
    cloudEdge: 'Cloud reading apps win on recommendations and automatic sync. Local-first wins on ownership, offline reading and no account.',
    hi: {
      title: 'Reading Tracker बनाम क्लाउड रीडिंग ऐप',
      lede: 'पढ़ने का इतिहास रुचियाँ, दिनचर्या और ध्यान दिखाता है। इसे स्थानीय रखना चुपचाप लेकिन सार्थक चुनाव है।',
      rows: [
        { criterion: 'लाइब्रेरी कहाँ रहती है', local: 'ब्राउज़र या डिवाइस स्टोरेज', cloud: 'विक्रेता खाता', edge: 'local' },
        { criterion: 'ऑफ़लाइन चलता है', local: 'हाँ, इंस्टॉल करने योग्य', cloud: 'आम तौर पर सिर्फ़ कैश', edge: 'local' },
        { criterion: 'खाता ज़रूरी', local: 'नहीं', cloud: 'हाँ', edge: 'local' },
        { criterion: 'कीमत', local: 'मुफ़्त, हर सुविधा', cloud: 'सदस्यता या विज्ञापन', edge: 'local' },
        { criterion: 'बैकअप', local: 'आपके नियंत्रण वाला एन्क्रिप्टेड निर्यात', cloud: 'प्रबंधित, विक्रेता के पास', edge: 'tie' },
        { criterion: 'सिफ़ारिशें', local: 'कोई नहीं', cloud: 'व्यक्तिगत खोज', edge: 'cloud' },
        { criterion: 'कई डिवाइस सिंक', local: 'मैन्युअल स्थानांतरण', cloud: 'स्वचालित', edge: 'cloud' },
      ],
      cloudEdge: 'क्लाउड रीडिंग ऐप्स सिफ़ारिशों और अपने-आप सिंक में जीतते हैं। लोकल-फ़र्स्ट स्वामित्व, ऑफ़लाइन पढ़ाई और बिना खाते में जीतता है।',
    },
  },
  {
    slug: 'notes',
    title: 'A local notes stack vs SaaS notes',
    app: 'CensorisLabs stack',
    appId: 'reading-tracker',
    lede: 'Notes are where thinking happens. A local stack is less convenient to set up, but it does not disappear when a vendor pivots.',
    rows: [
      { criterion: 'Where notes live', local: 'Markdown or SQLite on disk', cloud: 'Vendor workspace', edge: 'local' },
      { criterion: 'Works offline', local: 'Yes', cloud: 'Often partial', edge: 'local' },
      { criterion: 'Account required', local: 'No', cloud: 'Yes', edge: 'local' },
      { criterion: 'Price', local: 'Free or one-time', cloud: 'Per-seat subscription', edge: 'local' },
      { criterion: 'Real-time collaboration', local: 'Git or file sync', cloud: 'Live multiplayer editing', edge: 'cloud' },
      { criterion: 'Managed backups', local: 'You run them', cloud: 'Vendor runs them', edge: 'cloud' },
      { criterion: 'Long-term readability', local: 'Plain files, decades of tools', cloud: 'Depends on export quality', edge: 'local' },
    ],
    cloudEdge: 'SaaS notes win on real-time collaboration and managed backups. Local-first wins on permanence, price and offline access.',
    hi: {
      title: 'लोकल नोट्स स्टैक बनाम SaaS नोट्स',
      lede: 'सोच नोट्स में होती है। लोकल स्टैक सेट करना कम आसान है, लेकिन विक्रेता के भटकने पर यह गायब नहीं होता।',
      rows: [
        { criterion: 'नोट्स कहाँ रहते हैं', local: 'डिस्क पर Markdown या SQLite', cloud: 'विक्रेता कार्यक्षेत्र', edge: 'local' },
        { criterion: 'ऑफ़लाइन चलता है', local: 'हाँ', cloud: 'अक्सर आंशिक', edge: 'local' },
        { criterion: 'खाता ज़रूरी', local: 'नहीं', cloud: 'हाँ', edge: 'local' },
        { criterion: 'कीमत', local: 'मुफ़्त या एकमुश्त', cloud: 'प्रति-सीट सदस्यता', edge: 'local' },
        { criterion: 'रीयल-टाइम सहयोग', local: 'Git या फ़ाइल सिंक', cloud: 'लाइव मल्टीप्लेयर एडिटिंग', edge: 'cloud' },
        { criterion: 'प्रबंधित बैकअप', local: 'आप चलाते हैं', cloud: 'विक्रेता चलाता है', edge: 'cloud' },
        { criterion: 'दीर्घकालिक पठनीयता', local: 'सादी फ़ाइलें, दशकों के औज़ार', cloud: 'निर्यात की गुणवत्ता पर निर्भर', edge: 'local' },
      ],
      cloudEdge: 'SaaS नोट्स रीयल-टाइम सहयोग और प्रबंधित बैकअप में जीतते हैं। लोकल-फ़र्स्ट स्थायित्व, कीमत और ऑफ़लाइन पहुँच में जीतता है।',
    },
  },
]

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
