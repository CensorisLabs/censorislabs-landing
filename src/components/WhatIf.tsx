import { useState } from 'react'

import { useLanguage } from '../i18n'

type Scenario = {
  id: string
  label: string
  question: string
  premise: string
  cloud: string
  local: string
  cloudScore: number
  localScore: number
  cloudCost: string
  localCost: string
}

const SCENARIOS: Scenario[] = [
  {
    id: 'offline',
    label: 'NO INTERNET',
    question: 'What if the network disappears for a month?',
    premise: 'The router dies, the ISP has an outage, or you travel somewhere with no signal.',
    cloud: 'The app opens to a login screen. Your files are reachable only through a cache you do not control.',
    local: 'Every tool launches from disk and reads its local database. The network was never in the path.',
    cloudScore: 8,
    localScore: 100,
    cloudCost: 'Subscription keeps charging',
    localCost: 'No bill for being offline',
  },
  {
    id: 'shutdown',
    label: 'VENDOR SHUTS DOWN',
    question: 'What if the company behind your app closes?',
    premise: 'A funding round falls through and the service announces a shutdown date.',
    cloud: 'Exports are promised, then delayed. The API goes dark and the desktop client stops authenticating.',
    local: 'The installed version keeps working. Your data was already a file on your machine.',
    cloudScore: 22,
    localScore: 100,
    cloudCost: 'Migration scramble',
    localCost: 'Nothing to migrate',
  },
  {
    id: 'account',
    label: 'ACCOUNT BANNED',
    question: 'What if your account is suspended by mistake?',
    premise: 'An automated moderation system flags you and locks the account.',
    cloud: 'You lose access to years of notes, photos, and records while support reviews the case.',
    local: 'There is no account to suspend. The app has no authority to lock you out of your own files.',
    cloudScore: 0,
    localScore: 100,
    cloudCost: 'Appeal queue',
    localCost: 'No account exists',
  },
  {
    id: 'price',
    label: 'PRICE TRIPLES',
    question: 'What if the subscription price triples?',
    premise: 'The vendor changes the plan and moves every useful feature behind the new tier.',
    cloud: 'You pay, downgrade, or abandon the workflow you built. Exporting is possible but painful.',
    local: 'The price is zero and the feature list does not change. There is no upgrade button.',
    cloudScore: 35,
    localScore: 100,
    cloudCost: 'New monthly bill',
    localCost: 'Free forever',
  },
]

export default function WhatIf() {
  const { t } = useLanguage()
  const [active, setActive] = useState(SCENARIOS[0].id)
  const [ran, setRan] = useState(false)
  const scenario = SCENARIOS.find(item => item.id === active) ?? SCENARIOS[0]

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

        <div className="bp-whatif__tabs" role="tablist" aria-label="Failure scenarios">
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
              {item.label}
            </button>
          ))}
        </div>

        <div className="bp-whatif" id="what-if-panel" role="tabpanel">
          <div className="bp-whatif__question">
            <span className="bp-history__stamp">SCENARIO · {scenario.label}</span>
            <h3>{scenario.question}</h3>
            <p>{scenario.premise}</p>
            <button type="button" className="bp-btn" onClick={() => setRan(true)}>
              [ RUN SIMULATION ]
            </button>
          </div>

          <div className={`bp-whatif__compare ${ran ? 'bp-whatif__compare--ran' : ''}`}>
            <article className="bp-whatif__card bp-whatif__card--cloud">
              <p className="bp-whatif__card-label">CLOUD-DEPENDENT</p>
              <p className="bp-whatif__score">{scenario.cloudScore}<span>%</span></p>
              <div className="bp-whatif__meter" aria-hidden="true"><span style={{ width: ran ? `${scenario.cloudScore}%` : '0%' }} /></div>
              <p className="bp-whatif__outcome">{scenario.cloud}</p>
              <p className="bp-whatif__cost">{scenario.cloudCost}</p>
            </article>
            <article className="bp-whatif__card bp-whatif__card--local">
              <p className="bp-whatif__card-label">LOCAL-FIRST</p>
              <p className="bp-whatif__score">{scenario.localScore}<span>%</span></p>
              <div className="bp-whatif__meter" aria-hidden="true"><span style={{ width: ran ? `${scenario.localScore}%` : '0%' }} /></div>
              <p className="bp-whatif__outcome">{scenario.local}</p>
              <p className="bp-whatif__cost">{scenario.localCost}</p>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
