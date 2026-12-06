import { useLanguage } from '../i18n'

type Item = {
  q: string
  qHi: string
  a: string
  aHi: string
  href?: string
  link?: string
  linkHi?: string
}

const ITEMS: Item[] = [
  {
    q: 'Windows says “Windows protected your PC”. Is the file unsafe?',
    qHi: 'Windows कहता है “Windows protected your PC”। क्या फ़ाइल असुरक्षित है?',
    a: 'That is SmartScreen’s default warning for an installer from a publisher it has not seen often. Check the file name, verify its SHA-256, then choose More info → Run anyway if it matches. The app page explains the exact steps.',
    aHi: 'यह SmartScreen की डिफ़ॉल्ट चेतावनी है जब उसने उस प्रकाशक के इंस्टॉलर कम देखे हों। फ़ाइल का नाम जाँचें, उसका SHA-256 सत्यापित करें, फिर मेल खाने पर More info → Run anyway चुनें। ऐप पेज पूरे कदम बताता है।',
    href: '#/apps',
    link: 'Choose your app',
    linkHi: 'अपना ऐप चुनें',
  },
  {
    q: 'Android or Play Protect blocks the APK.',
    qHi: 'Android या Play Protect APK रोक देता है।',
    a: 'Allow your browser or file manager to install unknown apps when prompted, then open the APK. If Play Protect shows a warning, choose More details → Install anyway. You can turn the permission off again after installing.',
    aHi: 'संकेत आने पर ब्राउज़र या फ़ाइल मैनेजर को अज्ञात ऐप इंस्टॉल करने दें, फिर APK खोलें। Play Protect चेतावनी दिखाए तो More details → Install anyway चुनें। इंस्टॉल के बाद अनुमति फिर बंद कर सकते हैं।',
    href: '#/apps',
    link: 'Open app install steps',
    linkHi: 'ऐप इंस्टॉल कदम खोलें',
  },
  {
    q: 'The checksum does not match. What should I do?',
    qHi: 'चेकसम मेल नहीं खाता। क्या करूँ?',
    a: 'Do not run the file. Delete it, download again from this site or the official GitHub release, and verify the new copy. A mismatch means the bytes differ from the published build, even if the file name looks right.',
    aHi: 'फ़ाइल न चलाएँ। उसे हटाएँ, इस साइट या आधिकारिक GitHub रिलीज़ से फिर डाउनलोड करें, और नई प्रति सत्यापित करें। मेल न खाने का मतलब है कि बाइट्स प्रकाशित बिल्ड से अलग हैं, चाहे नाम सही लगे।',
    href: '#/matrix',
    link: 'Open the checksum verifier',
    linkHi: 'चेकसम सत्यापन खोलें',
  },
  {
    q: 'The download is 0 bytes or never starts.',
    qHi: 'डाउनलोड 0 बाइट्स है या शुरू ही नहीं होता।',
    a: 'GitHub release downloads can fail on a weak connection or when a proxy blocks the asset host. Check the release status page for the published version, then retry from the version link. Avoid third-party mirror sites.',
    aHi: 'कमज़ोर कनेक्शन या प्रॉक्सी द्वारा एसेट होस्ट रोके जाने पर GitHub रिलीज़ डाउनलोड विफल हो सकता है। रिलीज़ स्थिति पेज पर प्रकाशित वर्ज़न देखें, फिर वर्ज़न लिंक से दोबारा कोशिश करें। तीसरे पक्ष की मिरर साइटों से बचें।',
    href: '#/status',
    link: 'Check release status',
    linkHi: 'रिलीज़ स्थिति देखें',
  },
  {
    q: 'Where does the app store my data?',
    qHi: 'ऐप मेरा डेटा कहाँ रखता है?',
    a: 'In the app’s own local database or files on your device. There is no CensorisLabs account and no server-side copy. This website’s own browser keys are listed on the data page.',
    aHi: 'आपके डिवाइस पर ऐप के अपने लोकल डेटाबेस या फ़ाइलों में। कोई CensorisLabs खाता और कोई सर्वर-साइड प्रति नहीं। इस वेबसाइट की अपनी ब्राउज़र कुंजियाँ डेटा पेज पर सूचीबद्ध हैं।',
    href: '#/data',
    link: 'See this site’s browser data',
    linkHi: 'इस साइट का ब्राउज़र डेटा देखें',
  },
  {
    q: 'How do I back up or move my data?',
    qHi: 'मैं अपना डेटा बैकअप या स्थानांतरित कैसे करूँ?',
    a: 'Use the app’s export action: JSON or CSV where offered, plus an encrypted backup for apps that support one. Keep the backup on a drive you own. The site cannot recover data because it never had a copy.',
    aHi: 'ऐप का निर्यात विकल्प इस्तेमाल करें: जहाँ हो वहाँ JSON या CSV, और जिन ऐप में हो वहाँ एन्क्रिप्टेड बैकअप। बैकअप अपनी ड्राइव पर रखें। साइट डेटा वापस नहीं ला सकती क्योंकि उसके पास कभी प्रति नहीं थी।',
    href: '#/apps',
    link: 'Open an app page',
    linkHi: 'ऐप पेज खोलें',
  },
  {
    q: 'Can I use the apps without internet?',
    qHi: 'क्या मैं ऐप बिना इंटरनेट इस्तेमाल कर सकता हूँ?',
    a: 'Yes. The installed apps are designed for offline use. The website itself is installable and caches its shell, so previously loaded sections and the offline page keep working. Some optional content, such as release metadata or news feeds, needs a connection.',
    aHi: 'हाँ। इंस्टॉल किए ऐप ऑफ़लाइन उपयोग के लिए बने हैं। वेबसाइट भी इंस्टॉल हो सकती है और अपना शेल कैश करती है, इसलिए पहले खुले सेक्शन और ऑफ़लाइन पेज चलते रहते हैं। कुछ वैकल्पिक सामग्री, जैसे रिलीज़ मेटाडेटा या समाचार फ़ीड, के लिए कनेक्शन चाहिए।',
    href: '#/security',
    link: 'Read the security model',
    linkHi: 'सुरक्षा मॉडल पढ़ें',
  },
  {
    q: 'How do I remove everything?',
    qHi: 'मैं सब कुछ कैसे हटाऊँ?',
    a: 'Uninstall the app and delete its data from the device, then remove any backups you made. For this website, clear the listed keys individually or all at once. Browser settings → site data removes the same storage.',
    aHi: 'ऐप अनइंस्टॉल करें और डिवाइस से उसका डेटा हटाएँ, फिर अपने बनाए बैकअप हटाएँ। इस वेबसाइट के लिए सूचीबद्ध कुंजियाँ अलग-अलग या सब एक साथ साफ़ करें। ब्राउज़र सेटिंग्स → साइट डेटा वही स्टोरेज हटाता है।',
    href: '#/data',
    link: 'Manage browser data',
    linkHi: 'ब्राउज़र डेटा प्रबंधित करें',
  },
  {
    q: 'Why is there no account, login or cloud sync?',
    qHi: 'खाता, लॉगिन या क्लाउड सिंक क्यों नहीं है?',
    a: 'Those features require a server that holds a copy of your data and an identity that can be suspended. The trade-off is deliberate: you handle backup and transfer, and no vendor can lock you out. The comparison pages name where cloud apps still win.',
    aHi: 'उन सुविधाओं के लिए ऐसा सर्वर चाहिए जो आपके डेटा की प्रति रखे और ऐसी पहचान जिसे बंद किया जा सके। यह सौदा जानबूझकर है: बैकअप और स्थानांतरण आप संभालते हैं, और कोई विक्रेता आपको बाहर नहीं कर सकता। तुलना पेज बताते हैं कि क्लाउड ऐप अब भी कहाँ जीतते हैं।',
    href: '#/compare',
    link: 'Read the comparisons',
    linkHi: 'तुलनाएँ पढ़ें',
  },
]

export default function Help() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
  return (
    <section className="section suite-page" aria-labelledby="help-title">
      <div className="container">
        <a className="suite-back" href="#top">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{t('HELP · INSTALL AND DATA', 'सहायता · इंस्टॉल और डेटा')}</p>
        <h1 className="suite-page-title" id="help-title">{t('When a download looks wrong.', 'जब डाउनलोड गड़बड़ लगे।')}</h1>
        <p className="suite-lede">
          {t('Short answers for the warnings, failed downloads and data questions that come up most. If your case is not here, email the address in the footer with the app name, version and exact message.', 'चेतावनियों, विफल डाउनलोड और डेटा के सबसे आम सवालों के छोटे जवाब। अगर आपका मामला यहाँ नहीं है, तो फ़ुटर के पते पर ऐप का नाम, वर्ज़न और पूरा संदेश भेजें।')}
        </p>

        <div className="bp-doc">
          {ITEMS.map((item, index) => (
            <details className="suite-version__more" key={item.q} open={index === 0}>
              <summary>{showHi ? item.qHi : item.q}</summary>
              <p>{showHi ? item.aHi : item.a}</p>
              {item.href && <a className="bp-link bp-link--sm" href={item.href}>{showHi ? item.linkHi : item.link} ↗</a>}
            </details>
          ))}
        </div>

        <p className="suite-checkout-note">
          {t('Never install a file from a mirror, a chat attachment or an unofficial link. Only this site and the official CensorisLabs GitHub releases are supported.', 'किसी मिरर, चैट अटैचमेंट या अनौपचारिक लिंक से फ़ाइल कभी इंस्टॉल न करें। सिर्फ़ यह साइट और आधिकारिक CensorisLabs GitHub रिलीज़ समर्थित हैं।')}
        </p>
      </div>
    </section>
  )
}
