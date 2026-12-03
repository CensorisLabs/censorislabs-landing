import { useLanguage } from '../i18n'

const SHORTCUTS: [string, string, string][] = [
  ['Ctrl / ⌘ + K', 'Open site search', 'साइट खोज खोलें'],
  ['/', 'Open search when not typing in a field', 'फ़ील्ड में न लिखते समय खोज खोलें'],
  ['Esc', 'Close search or menu', 'खोज या मेन्यू बंद करें'],
  ['Tab / Shift + Tab', 'Move focus forward or back', 'फ़ोकस आगे या पीछे ले जाएँ'],
  ['Enter / Space', 'Activate the focused control', 'फ़ोकस किए नियंत्रण को सक्रिय करें'],
  ['Arrow keys', 'Move between blueprint zones or the arcade', 'ब्लूप्रिंट ज़ोन या आर्केड के बीच घूमें'],
  ['W A S D', 'Move in Packet Snake when the game is focused', 'खेल फ़ोकस होने पर Packet Snake में चलें'],
]

const CONTENT = {
  en: {
    eyebrow: 'ACCESSIBILITY · STATEMENT',
    title: 'Built to be used, not just viewed.',
    lede: 'This site aims to meet WCAG 2.2 AA for the pages and interactive sections it ships. It has not been independently audited.',
    inPlace: 'What is in place',
    gaps: 'Known gaps',
    shortcuts: 'Keyboard shortcuts',
    keys: 'KEYS',
    action: 'ACTION',
    items: [
      'A skip link, landmark structure, and a visible focus ring on every interactive element.',
      'Keyboard support for the blueprint zones, command palette, history tabs, what-if scenarios, stack audit, and Packet Snake.',
      'Reduced-motion handling: animated packets, shimmer loading, meter transitions and the caret stop when the OS asks for less motion.',
      'Form controls with labels; tables with captions; decorative SVG marked as such.',
      'Color is not the only signal: status text and labels accompany every meter and state.',
    ],
    gapsList: [
      'The blueprint is a spatial diagram; the zone list and callout text are the accessible equivalent, but the spatial relationship is not fully conveyed.',
      'The arcade grid is a visual game. It has keyboard controls and a text status, but no audio or alternative non-spatial mode.',
      'Long-form Hindi translation is complete across field notes, comparisons, security, accessibility and the roadmap.',
    ],
    note: 'If something is unusable with a keyboard or screen reader, the contact link in the footer is the right place to report it.',
  },
  hi: {
    eyebrow: 'सुगम्यता · वक्तव्य',
    title: 'देखने के लिए नहीं, इस्तेमाल के लिए बना।',
    lede: 'यह साइट अपने पेजों और इंटरैक्टिव हिस्सों के लिए WCAG 2.2 AA का लक्ष्य रखती है। इसका स्वतंत्र ऑडिट नहीं हुआ है।',
    inPlace: 'क्या मौजूद है',
    gaps: 'ज्ञात कमियाँ',
    shortcuts: 'कीबोर्ड शॉर्टकट',
    keys: 'कुंजियाँ',
    action: 'कार्रवाई',
    items: [
      'स्किप लिंक, लैंडमार्क संरचना, और हर इंटरैक्टिव तत्व पर दिखने वाला फ़ोकस रिंग।',
      'ब्लूप्रिंट ज़ोन, कमांड पैलेट, हिस्ट्री टैब, व्हाट-इफ़ परिदृश्य, स्टैक ऑडिट और Packet Snake के लिए कीबोर्ड समर्थन।',
      'कम-गति हैंडलिंग: OS कम मोशन माँगे तो एनिमेटेड पैकेट, शिमर लोडिंग, मीटर ट्रांज़िशन और कैरेट रुक जाते हैं।',
      'लेबल वाले फ़ॉर्म नियंत्रण; कैप्शन वाली तालिकाएँ; सजावटी SVG को वैसा ही चिह्नित किया गया।',
      'रंग अकेला संकेत नहीं: हर मीटर और स्थिति के साथ स्थिति पाठ और लेबल हैं।',
    ],
    gapsList: [
      'ब्लूप्रिंट एक स्थानिक आरेख है; ज़ोन सूची और कॉलआउट पाठ सुलभ विकल्प हैं, लेकिन स्थानिक संबंध पूरी तरह नहीं बताया जाता।',
      'आर्केड ग्रिड एक दृश्य खेल है। इसमें कीबोर्ड नियंत्रण और पाठ स्थिति है, लेकिन ऑडियो या वैकल्पिक गैर-स्थानिक मोड नहीं।',
      'लंबी हिंदी अनुवाद अब फ़ील्ड नोट्स, तुलनाओं, सुरक्षा, सुगम्यता और रोडमैप में पूरा है।',
    ],
    note: 'अगर कुछ कीबोर्ड या स्क्रीन रीडर से इस्तेमाल नहीं हो पाता, तो फ़ुटर का संपर्क लिंक सही जगह है।',
  },
}

export default function AccessibilityPage() {
  const { lang, t } = useLanguage()
  const copy = CONTENT[lang]
  return (
    <section className="section suite-page" aria-labelledby="a11y-title">
      <div className="container">
        <a className="suite-back" href="#top">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 className="suite-page-title" id="a11y-title">{copy.title}</h1>
        <p className="suite-lede">{copy.lede}</p>

        <div className="bp-doc">
          <h2>{copy.inPlace}</h2>
          <ul>{copy.items.map(item => <li key={item}>{item}</li>)}</ul>

          <h2>{copy.gaps}</h2>
          <ul>{copy.gapsList.map(item => <li key={item}>{item}</li>)}</ul>

          <h2>{copy.shortcuts}</h2>
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label={copy.shortcuts}>
              <thead><tr><th>{copy.keys}</th><th>{copy.action}</th></tr></thead>
              <tbody>{SHORTCUTS.map(([keys, action, hindi]) => <tr key={keys}><td className="bp-table__name">{keys}</td><td>{lang === 'hi' ? hindi : action}</td></tr>)}</tbody>
            </table>
          </div>

          <p className="suite-checkout-note">{copy.note}</p>
        </div>
      </div>
    </section>
  )
}
