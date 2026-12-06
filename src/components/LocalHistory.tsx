import { useState } from 'react'

import { useLanguage } from '../i18n'

type Milestone = {
  year: string
  title: string
  titleHi: string
  tag: string
  tagHi: string
  body: string
  bodyHi: string
  lesson: string
  lessonHi: string
}

const MILESTONES: Milestone[] = [
  {
    year: '1971',
    title: 'Unix ships with the source',
    titleHi: 'Unix सोर्स के साथ आया',
    tag: 'OWNERSHIP',
    tagHi: 'स्वामित्व',
    body: 'Bell Labs distributes Unix as source code. Teams can read, change, and keep the software they depend on.',
    bodyHi: 'बेल लैब्स ने Unix सोर्स कोड के रूप में बाँटा। टीमें उस सॉफ़्टवेयर को पढ़, बदल और रख सकती थीं जिस पर वे निर्भर थीं।',
    lesson: 'Software you can inspect is software you can outlive.',
    lessonHi: 'जिस सॉफ़्टवेयर को आप देख सकते हैं, वह आपके साथ ज़्यादा टिकता है।',
  },
  {
    year: '1984',
    title: 'The personal computer arrives',
    titleHi: 'पर्सनल कंप्यूटर आया',
    tag: 'ON-DEVICE',
    tagHi: 'डिवाइस पर',
    body: 'The Macintosh puts a usable computer on a desk. The data lives beside the person doing the work.',
    bodyHi: 'मैकिंटोश ने डेस्क पर काम का कंप्यूटर रखा। डेटा उसी व्यक्ति के पास रहता था जो काम कर रहा था।',
    lesson: 'Personal computing starts as a local-first idea.',
    lessonHi: 'पर्सनल कंप्यूटिंग की शुरुआत लोकल-फ़र्स्ट विचार से होती है।',
  },
  {
    year: '1993',
    title: 'The browser opens a door',
    titleHi: 'ब्राउज़र ने दरवाज़ा खोला',
    tag: 'NETWORK',
    tagHi: 'नेटवर्क',
    body: 'Mosaic makes the web visual. Pages become reachable, but the document still lives on a server.',
    bodyHi: 'मोज़ेक ने वेब को दिखने लायक बनाया। पेज पहुँच में आए, लेकिन दस्तावेज़ अब भी सर्वर पर रहता था।',
    lesson: 'Convenience quietly moves the copy away from you.',
    lessonHi: 'सुविधा चुपचाप आपकी कॉपी आपसे दूर कर देती है।',
  },
  {
    year: '2006',
    title: 'Software becomes a subscription',
    titleHi: 'सॉफ़्टवेयर सदस्यता बन गया',
    tag: 'RENTAL',
    tagHi: 'किराया',
    body: 'SaaS normalises accounts, recurring fees, and data held in someone else’s database.',
    bodyHi: 'SaaS ने खाते, आवर्ती शुल्क और दूसरे के डेटाबेस में रखा डेटा सामान्य बना दिया।',
    lesson: 'Access replaces ownership, and the bill never ends.',
    lessonHi: 'पहुँच ने स्वामित्व की जगह ली, और बिल कभी ख़त्म नहीं हुआ।',
  },
  {
    year: '2008',
    title: 'Apps move to the phone',
    titleHi: 'ऐप फ़ोन पर आए',
    tag: 'ON-DEVICE',
    tagHi: 'डिवाइस पर',
    body: 'Mobile app stores put powerful tools in pockets — while tying installation and updates to a central gatekeeper.',
    bodyHi: 'मोबाइल ऐप स्टोर ने जेब में ताक़तवर औज़ार रखे — पर इंस्टॉल और अपडेट एक केंद्रीय द्वारपाल से बाँध दिए।',
    lesson: 'Local compute returns, but the permission layer stays remote.',
    lessonHi: 'लोकल कंप्यूट वापस आया, पर अनुमति की परत दूर रही।',
  },
  {
    year: '2015',
    title: 'Service workers make offline normal',
    titleHi: 'सर्विस वर्कर ने ऑफ़लाइन सामान्य बनाया',
    tag: 'RESILIENCE',
    tagHi: 'मज़बूती',
    body: 'Progressive web apps cache their own interface and keep working through bad networks.',
    bodyHi: 'प्रोग्रेसिव वेब ऐप ने अपना इंटरफ़ेस कैश किया और खराब नेटवर्क में भी चलते रहे।',
    lesson: 'The browser can be a local runtime, not just a remote window.',
    lessonHi: 'ब्राउज़र सिर्फ़ दूर की खिड़की नहीं, लोकल रनटाइम भी हो सकता है।',
  },
  {
    year: '2019',
    title: 'CRDTs escape the lab',
    titleHi: 'CRDT लैब से बाहर आए',
    tag: 'SYNC',
    tagHi: 'सिंक',
    body: 'Conflict-free replicated data types let devices edit independently and reconcile later without a central authority.',
    bodyHi: 'कॉन्फ़्लिक्ट-फ़्री रेप्लिकेटेड डेटा टाइप ने डिवाइसों को अलग-अलग संपादन और बाद में बिना केंद्रीय अधिकार के मिलान की सुविधा दी।',
    lesson: 'Sync can be optional instead of mandatory.',
    lessonHi: 'सिंक अनिवार्य नहीं, वैकल्पिक हो सकता है।',
  },
  {
    year: '2023',
    title: 'Models run on the machine',
    titleHi: 'मॉडल मशीन पर चले',
    tag: 'PRIVACY',
    tagHi: 'निजता',
    body: 'Small language models begin running on consumer hardware, keeping prompts and documents on-device.',
    bodyHi: 'छोटे भाषा मॉडल आम हार्डवेयर पर चलने लगे, प्रॉम्प्ट और दस्तावेज़ डिवाइस पर ही रखते हुए।',
    lesson: 'Intelligence does not have to leave the room.',
    lessonHi: 'बुद्धिमत्ता को कमरे से बाहर जाना ज़रूरी नहीं।',
  },
  {
    year: '2026',
    title: 'CensorisLabs builds the quiet stack',
    titleHi: 'CensorisLabs ने शांत स्टैक बनाया',
    tag: 'NOW',
    tagHi: 'अब',
    body: 'A suite of free, account-free tools: files on your disk, compute on your device, network optional.',
    bodyHi: 'मुफ़्त, बिना खाते वाले औज़ारों का सूट: फ़ाइलें आपकी डिस्क पर, गणना आपके डिवाइस पर, नेटवर्क वैकल्पिक।',
    lesson: 'The future can look a lot like the local past — with better tools.',
    lessonHi: 'भविष्य लोकल अतीत जैसा दिख सकता है — बेहतर औज़ारों के साथ।',
  },
]

export default function LocalHistory() {
  const { lang, t } = useLanguage()
  const [selected, setSelected] = useState(MILESTONES.length - 1)
  const milestone = MILESTONES[selected]
  const showHi = lang === 'hi'

  return (
    <section className="bp-section" id="history" aria-labelledby="history-title">
      <div className="container">
        <p className="bp-eyebrow">{t('ARCHIVE DRAWER · A SHORT HISTORY OF LOCAL SOFTWARE', 'आर्काइव दराज़ · लोकल सॉफ़्टवेयर का संक्षिप्त इतिहास')}</p>
        <h2 className="bp-title bp-title--sm" id="history-title">{t('Every decade forgot the same lesson. Then learned it again.', 'हर दशक ने एक ही सबक भुलाया। फिर दोबारा सीखा।')}</h2>
        <p className="bp-history__lede">
          {t('Computing keeps swinging between the machine in front of you and the server far away. Select a year to see what changed — and what stayed true.', 'कंप्यूटिंग आपके सामने की मशीन और दूर के सर्वर के बीच झूलती रहती है। जानने के लिए कोई साल चुनें कि क्या बदला — और क्या सच रहा।')}
        </p>

        <div className="bp-history" role="tablist" aria-label={t('Local computing history', 'लोकल कंप्यूटिंग इतिहास')}>
          {MILESTONES.map((item, index) => (
            <button
              key={item.year}
              type="button"
              role="tab"
              aria-selected={selected === index}
              aria-controls="history-detail"
              className={`bp-history__year ${selected === index ? 'bp-history__year--active' : ''}`}
              onClick={() => setSelected(index)}
            >
              <span className="bp-history__dot" aria-hidden="true" />
              <span className="bp-history__label">{item.year}</span>
              <span className="bp-history__tag">{showHi ? item.tagHi : item.tag}</span>
            </button>
          ))}
        </div>

        <div className="bp-history__detail" id="history-detail" role="tabpanel" aria-live="polite">
          <div className="bp-history__head">
            <span className="bp-history__stamp">{milestone.year} · {showHi ? milestone.tagHi : milestone.tag}</span>
            <h3>{showHi ? milestone.titleHi : milestone.title}</h3>
          </div>
          <p>{showHi ? milestone.bodyHi : milestone.body}</p>
          <p className="bp-history__lesson"><span aria-hidden="true">▸</span> {showHi ? milestone.lessonHi : milestone.lesson}</p>
        </div>
      </div>
    </section>
  )
}
