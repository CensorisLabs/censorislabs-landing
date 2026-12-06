import { useLanguage } from '../i18n'

type Section = { heading: string; items: string[]; ordered?: boolean }

const CONTENT: Record<'en' | 'hi', { eyebrow: string; title: string; lede: string; sections: Section[]; note: string }> = {
  en: {
    eyebrow: 'SECURITY · PRIVACY THREAT MODEL',
    title: 'What the network can see.',
    lede: 'A plain description of the data this site and the apps handle, where it lives, and what can be verified without trusting a badge.',
    sections: [
      {
        heading: 'The site',
        items: [
          'No analytics, advertising, session recording or third-party scripts.',
          'Fonts are self-hosted. There is no Google Fonts or CDN request.',
          'No cookies are set by this site. Preferences are stored in localStorage.',
          'Release metadata is read from the public GitHub API. That request exposes your IP to GitHub, as any GitHub link would.',
        ],
      },
      {
        heading: 'Local data',
        items: [
          'Theme, low-end mode, language, arcade high score, stack audit, roadmap votes and page preferences are stored in this browser only.',
          'Search keeps the names of recently viewed pages, and the data playground keeps any notes you add, in this browser. Clear recent pages from search and clear playground notes with its two-step button.',
          'Release metadata is cached in sessionStorage for five minutes and disappears when the tab closes.',
          'Clearing site data removes all of it. There is no server-side copy and no account to delete.',
          'App data lives in the app’s own storage or database. The site cannot read it.',
        ],
      },
      {
        heading: 'Threat model',
        items: [
          'Protected against: passive analytics, cross-site tracking, vendor account bans, server shutdowns, and silent cloud-side edits to local records.',
          'Not protected against: a compromised device, malware with filesystem access, physical access to an unlocked device, or an attacker who can modify the app binary before you install it.',
          'Installer authenticity: direct downloads are not a substitute for code signing. Verify the file hash shown on the app page against the release asset before running it.',
          'Backups: local-first means you are the backup operator. Keep an encrypted copy somewhere you control.',
        ],
      },
      {
        heading: 'How to verify',
        ordered: true,
        items: [
          'Open DevTools → Network and load a page. Only same-origin assets and the GitHub release API should appear.',
          'Open Application → Local Storage. You will see only preference keys, not browsing history or app content.',
          'Disconnect the network after the first visit. The cached shell should still load.',
        ],
      },
    ],
    note: 'This page is a description of current behavior, not an independent audit or a security certification.',
  },
  hi: {
    eyebrow: 'सुरक्षा · निजता ख़तरा मॉडल',
    title: 'नेटवर्क क्या देख सकता है।',
    lede: 'इस साइट और ऐप्स के डेटा का सीधा विवरण, वह कहाँ रहता है, और बैज पर भरोसा किए बिना क्या सत्यापित किया जा सकता है।',
    sections: [
      {
        heading: 'साइट',
        items: [
          'कोई एनालिटिक्स, विज्ञापन, सत्र रिकॉर्डिंग या तृतीय-पक्ष स्क्रिप्ट नहीं।',
          'फ़ॉन्ट स्वयं-होस्टेड हैं। कोई Google Fonts या CDN अनुरोध नहीं।',
          'यह साइट कुकी नहीं सेट करती। प्राथमिकताएँ localStorage में रहती हैं।',
          'रिलीज़ मेटाडेटा सार्वजनिक GitHub API से पढ़ा जाता है। वह अनुरोध आपका IP GitHub को दिखाता है, जैसे कोई भी GitHub लिंक।',
        ],
      },
      {
        heading: 'स्थानीय डेटा',
        items: [
          'थीम, लो-एंड मोड, भाषा, आर्केड हाई स्कोर, स्टैक ऑडिट, रोडमैप वोट और पेज प्राथमिकताएँ सिर्फ़ इस ब्राउज़र में रहते हैं।',
          'खोज हाल में देखे पेजों के नाम रखती है, और डेटा प्लेग्राउंड आपके जोड़े नोट रखता है — इसी ब्राउज़र में। खोज से हाल के पेज साफ़ करें और प्लेग्राउंड के दो-चरणीय बटन से नोट साफ़ करें।',
          'रिलीज़ मेटाडेटा पाँच मिनट के लिए sessionStorage में कैश होता है और टैब बंद होने पर चला जाता है।',
          'साइट डेटा साफ़ करने पर यह सब हट जाता है। कोई सर्वर-साइड प्रति नहीं और हटाने के लिए कोई खाता नहीं।',
          'ऐप डेटा ऐप के अपने स्टोरेज या डेटाबेस में रहता है। साइट उसे नहीं पढ़ सकती।',
        ],
      },
      {
        heading: 'ख़तरा मॉडल',
        items: [
          'सुरक्षित: निष्क्रिय एनालिटिक्स, क्रॉस-साइट ट्रैकिंग, विक्रेता के खाता प्रतिबंध, सर्वर बंद होना, और स्थानीय रिकॉर्ड में क्लाउड से चुपचाप बदलाव।',
          'असुरक्षित: समझौता किया गया डिवाइस, फ़ाइलसिस्टम तक पहुँच वाला मैलवेयर, खुले डिवाइस तक भौतिक पहुँच, या इंस्टॉल से पहले ऐप बाइनरी बदलने वाला हमलावर।',
          'इंस्टॉलर की प्रामाणिकता: सीधे डाउनलोड कोड साइनिंग का विकल्प नहीं हैं। चलाने से पहले ऐप पेज पर दिखा फ़ाइल हैश रिलीज़ एसेट से मिलाएँ।',
          'बैकअप: लोकल-फ़र्स्ट का मतलब आप ही बैकअप ऑपरेटर हैं। अपने नियंत्रण में कहीं एन्क्रिप्टेड कॉपी रखें।',
        ],
      },
      {
        heading: 'कैसे सत्यापित करें',
        ordered: true,
        items: [
          'DevTools → Network खोलें और पेज लोड करें। सिर्फ़ same-origin एसेट और GitHub रिलीज़ API दिखने चाहिए।',
          'Application → Local Storage खोलें। सिर्फ़ preference कुंजियाँ दिखेंगी, ब्राउज़िंग इतिहास या ऐप सामग्री नहीं।',
          'पहली विज़िट के बाद नेटवर्क काटें। कैश शेल फिर भी लोड होना चाहिए।',
        ],
      },
    ],
    note: 'यह पेज मौजूदा व्यवहार का विवरण है, स्वतंत्र ऑडिट या सुरक्षा प्रमाणन नहीं।',
  },
}

export default function Security() {
  const { lang, t } = useLanguage()
  const copy = CONTENT[lang]
  return (
    <section className="section suite-page" aria-labelledby="security-title">
      <div className="container">
        <a className="suite-back" href="#top">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1 className="suite-page-title" id="security-title">{copy.title}</h1>
        <p className="suite-lede">{copy.lede}</p>

        <div className="bp-doc">
          {copy.sections.map(section => (
            <div key={section.heading}>
              <h2>{section.heading}</h2>
              {section.ordered
                ? <ol>{section.items.map(item => <li key={item}>{item}</li>)}</ol>
                : <ul>{section.items.map(item => <li key={item}>{item}</li>)}</ul>}
            </div>
          ))}
          <p className="suite-checkout-note">{copy.note} <a className="bp-link" href="/.well-known/security.txt">security.txt</a>.</p>
        </div>
      </div>
    </section>
  )
}
