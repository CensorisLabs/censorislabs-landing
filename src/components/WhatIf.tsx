import { useState } from 'react'

import { useLanguage } from '../i18n'

type Scenario = {
  id: string
  label: string
  labelHi: string
  question: string
  questionHi: string
  premise: string
  premiseHi: string
  cloud: string
  cloudHi: string
  local: string
  localHi: string
  cloudScore: number
  localScore: number
  cloudCost: string
  cloudCostHi: string
  localCost: string
  localCostHi: string
}

const SCENARIOS: Scenario[] = [
  {
    id: 'offline',
    label: 'NO INTERNET',
    labelHi: 'कोई इंटरनेट नहीं',
    question: 'What if the network disappears for a month?',
    questionHi: 'क्या हो अगर नेटवर्क एक महीने के लिए गायब हो जाए?',
    premise: 'The router dies, the ISP has an outage, or you travel somewhere with no signal.',
    premiseHi: 'राउटर बिगड़ जाए, ISP में आउटेज हो, या आप ऐसी जगह जाएँ जहाँ सिग्नल न हो।',
    cloud: 'The app opens to a login screen. Your files are reachable only through a cache you do not control.',
    cloudHi: 'ऐप लॉगिन स्क्रीन पर खुलता है। आपकी फ़ाइलें सिर्फ़ उस कैश से पहुँच में हैं जो आपके नियंत्रण में नहीं है।',
    local: 'Every tool launches from disk and reads its local database. The network was never in the path.',
    localHi: 'हर औज़ार डिस्क से खुलता है और अपना लोकल डेटाबेस पढ़ता है। नेटवर्क कभी रास्ते में था ही नहीं।',
    cloudScore: 8,
    localScore: 100,
    cloudCost: 'Subscription keeps charging',
    cloudCostHi: 'सदस्यता फिर भी कटती है',
    localCost: 'No bill for being offline',
    localCostHi: 'ऑफ़लाइन होने का कोई बिल नहीं',
  },
  {
    id: 'shutdown',
    label: 'VENDOR SHUTS DOWN',
    labelHi: 'विक्रेता बंद हो जाए',
    question: 'What if the company behind your app closes?',
    questionHi: 'क्या हो अगर आपके ऐप की कंपनी बंद हो जाए?',
    premise: 'A funding round falls through and the service announces a shutdown date.',
    premiseHi: 'फ़ंडिंग राउंड नहीं हुआ और सेवा बंद होने की तारीख़ बता देती है।',
    cloud: 'Exports are promised, then delayed. The API goes dark and the desktop client stops authenticating.',
    cloudHi: 'निर्यात का वादा होता है, फिर देरी। API बंद हो जाती है और डेस्कटॉप क्लाइंट प्रमाणन छोड़ देता है।',
    local: 'The installed version keeps working. Your data was already a file on your machine.',
    localHi: 'इंस्टॉल वर्ज़न चलता रहता है। आपका डेटा पहले से आपकी मशीन पर फ़ाइल था।',
    cloudScore: 22,
    localScore: 100,
    cloudCost: 'Migration scramble',
    cloudCostHi: 'माइग्रेशन की भागदौड़',
    localCost: 'Nothing to migrate',
    localCostHi: 'कुछ माइग्रेट करने को नहीं',
  },
  {
    id: 'account',
    label: 'ACCOUNT BANNED',
    labelHi: 'खाता प्रतिबंधित',
    question: 'What if your account is suspended by mistake?',
    questionHi: 'क्या हो अगर आपका खाता गलती से बंद कर दिया जाए?',
    premise: 'An automated moderation system flags you and locks the account.',
    premiseHi: 'स्वचालित मॉडरेशन आपको फ़्लैग करता है और खाता लॉक कर देता है।',
    cloud: 'You lose access to years of notes, photos, and records while support reviews the case.',
    cloudHi: 'सहायता के जाँच करने तक आप सालों के नोट्स, फ़ोटो और रिकॉर्ड से कट जाते हैं।',
    local: 'There is no account to suspend. The app has no authority to lock you out of your own files.',
    localHi: 'बंद करने के लिए कोई खाता ही नहीं। ऐप के पास आपकी अपनी फ़ाइलों से आपको बाहर रखने का अधिकार नहीं।',
    cloudScore: 0,
    localScore: 100,
    cloudCost: 'Appeal queue',
    cloudCostHi: 'अपील की कतार',
    localCost: 'No account exists',
    localCostHi: 'कोई खाता ही नहीं',
  },
  {
    id: 'price',
    label: 'PRICE TRIPLES',
    labelHi: 'कीमत तीन गुनी',
    question: 'What if the subscription price triples?',
    questionHi: 'क्या हो अगर सदस्यता की कीमत तीन गुनी हो जाए?',
    premise: 'The vendor changes the plan and moves every useful feature behind the new tier.',
    premiseHi: 'विक्रेता योजना बदलता है और हर उपयोगी सुविधा नए टियर के पीछे कर देता है।',
    cloud: 'You pay, downgrade, or abandon the workflow you built. Exporting is possible but painful.',
    cloudHi: 'आप भुगतान करते हैं, डाउनग्रेड करते हैं, या अपना बनाया काम छोड़ते हैं। निर्यात संभव है पर कष्टदायक।',
    local: 'The price is zero and the feature list does not change. There is no upgrade button.',
    localHi: 'कीमत शून्य है और सुविधा सूची नहीं बदलती। कोई अपग्रेड बटन नहीं।',
    cloudScore: 35,
    localScore: 100,
    cloudCost: 'New monthly bill',
    cloudCostHi: 'नया मासिक बिल',
    localCost: 'Free forever',
    localCostHi: 'हमेशा मुफ़्त',
  },
]

export default function WhatIf() {
  const { lang, t } = useLanguage()
  const [active, setActive] = useState(SCENARIOS[0].id)
  const [ran, setRan] = useState(false)
  const scenario = SCENARIOS.find(item => item.id === active) ?? SCENARIOS[0]
  const showHi = lang === 'hi'

  const choose = (id: string) => {
    setActive(id)
    setRan(false)
  }

  return (
    <section className="bp-section" id="what-if" aria-labelledby="what-if-title">
      <div className="container">
        <p className="bp-eyebrow">{t('FAILURE-MODE SIMULATOR · WHAT IF?', 'विफलता सिम्युलेटर · क्या हो अगर?')}</p>
        <h2 className="bp-title bp-title--sm" id="what-if-title">{t('Pick a disaster. See who keeps working.', 'कोई आपदा चुनें। देखें कौन काम करता रहता है।')}</h2>
        <p className="bp-history__lede">
          {t('Cloud-dependent software is excellent until the cloud is not there. Choose a scenario, then run the comparison.', 'क्लाउड पर निर्भर सॉफ़्टवेयर तब तक बढ़िया है जब तक क्लाउड मौजूद है। परिदृश्य चुनें, फिर तुलना चलाएँ।')}
        </p>

        <div className="bp-whatif__tabs" role="tablist" aria-label={t('Failure scenarios', 'विफलता परिदृश्य')}>
          {SCENARIOS.map(item => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active === item.id}
              aria-controls="what-if-panel"
              className={`bp-whatif__tab ${active === item.id ? 'bp-whatif__tab--active' : ''}`}
              onClick={() => choose(item.id)}
            >
              {showHi ? item.labelHi : item.label}
            </button>
          ))}
        </div>

        <div className="bp-whatif" id="what-if-panel" role="tabpanel">
          <div className="bp-whatif__question">
            <span className="bp-history__stamp">{t('SCENARIO', 'परिदृश्य')} · {showHi ? scenario.labelHi : scenario.label}</span>
            <h3>{showHi ? scenario.questionHi : scenario.question}</h3>
            <p>{showHi ? scenario.premiseHi : scenario.premise}</p>
            <button type="button" className="bp-btn" onClick={() => setRan(true)}>
              [ {t('RUN SIMULATION', 'सिमुलेशन चलाएँ')} ]
            </button>
          </div>

          <div className={`bp-whatif__compare ${ran ? 'bp-whatif__compare--ran' : ''}`}>
            <article className="bp-whatif__card bp-whatif__card--cloud">
              <p className="bp-whatif__card-label">{t('CLOUD-DEPENDENT', 'क्लाउड-निर्भर')}</p>
              <p className="bp-whatif__score">{scenario.cloudScore}<span>%</span></p>
              <div className="bp-whatif__meter" aria-hidden="true"><span style={{ width: ran ? `${scenario.cloudScore}%` : '0%' }} /></div>
              <p className="bp-whatif__outcome">{showHi ? scenario.cloudHi : scenario.cloud}</p>
              <p className="bp-whatif__cost">{showHi ? scenario.cloudCostHi : scenario.cloudCost}</p>
            </article>
            <article className="bp-whatif__card bp-whatif__card--local">
              <p className="bp-whatif__card-label">{t('LOCAL-FIRST', 'लोकल-फ़र्स्ट')}</p>
              <p className="bp-whatif__score">{scenario.localScore}<span>%</span></p>
              <div className="bp-whatif__meter" aria-hidden="true"><span style={{ width: ran ? `${scenario.localScore}%` : '0%' }} /></div>
              <p className="bp-whatif__outcome">{showHi ? scenario.localHi : scenario.local}</p>
              <p className="bp-whatif__cost">{showHi ? scenario.localCostHi : scenario.localCost}</p>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
