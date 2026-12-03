import { useState } from 'react'

import { useLanguage } from '../i18n'

type Milestone = {
  year: string
  title: string
  tag: string
  body: string
  lesson: string
}

const MILESTONES: Milestone[] = [
  {
    year: '1971',
    title: 'Unix ships with the source',
    tag: 'OWNERSHIP',
    body: 'Bell Labs distributes Unix as source code. Teams can read, change, and keep the software they depend on.',
    lesson: 'Software you can inspect is software you can outlive.',
  },
  {
    year: '1984',
    title: 'The personal computer arrives',
    tag: 'ON-DEVICE',
    body: 'The Macintosh puts a usable computer on a desk. The data lives beside the person doing the work.',
    lesson: 'Personal computing starts as a local-first idea.',
  },
  {
    year: '1993',
    title: 'The browser opens a door',
    tag: 'NETWORK',
    body: 'Mosaic makes the web visual. Pages become reachable, but the document still lives on a server.',
    lesson: 'Convenience quietly moves the copy away from you.',
  },
  {
    year: '2006',
    title: 'Software becomes a subscription',
    tag: 'RENTAL',
    body: 'SaaS normalises accounts, recurring fees, and data held in someone else’s database.',
    lesson: 'Access replaces ownership, and the bill never ends.',
  },
  {
    year: '2008',
    title: 'Apps move to the phone',
    tag: 'ON-DEVICE',
    body: 'Mobile app stores put powerful tools in pockets — while tying installation and updates to a central gatekeeper.',
    lesson: 'Local compute returns, but the permission layer stays remote.',
  },
  {
    year: '2015',
    title: 'Service workers make offline normal',
    tag: 'RESILIENCE',
    body: 'Progressive web apps cache their own interface and keep working through bad networks.',
    lesson: 'The browser can be a local runtime, not just a remote window.',
  },
  {
    year: '2019',
    title: 'CRDTs escape the lab',
    tag: 'SYNC',
    body: 'Conflict-free replicated data types let devices edit independently and reconcile later without a central authority.',
    lesson: 'Sync can be optional instead of mandatory.',
  },
  {
    year: '2023',
    title: 'Models run on the machine',
    tag: 'PRIVACY',
    body: 'Small language models begin running on consumer hardware, keeping prompts and documents on-device.',
    lesson: 'Intelligence does not have to leave the room.',
  },
  {
    year: '2026',
    title: 'CensorisLabs builds the quiet stack',
    tag: 'NOW',
    body: 'A suite of free, account-free tools: files on your disk, compute on your device, network optional.',
    lesson: 'The future can look a lot like the local past — with better tools.',
  },
]

export default function LocalHistory() {
  const { t } = useLanguage()
  const [selected, setSelected] = useState(MILESTONES.length - 1)
  const milestone = MILESTONES[selected]

  return (
    <section className="bp-section" id="history" aria-labelledby="history-title">
      <div className="container">
        <p className="bp-eyebrow">{t('ARCHIVE DRAWER · A SHORT HISTORY OF LOCAL SOFTWARE', 'आर्काइव दराज़ · लोकल सॉफ़्टवेयर का संक्षिप्त इतिहास')}</p>
        <h2 className="bp-title bp-title--sm" id="history-title">{t('Every decade forgot the same lesson. Then learned it again.', 'हर दशक ने एक ही सबक भुलाया। फिर दोबारा सीखा।')}</h2>
        <p className="bp-history__lede">
          {t('Computing keeps swinging between the machine in front of you and the server far away. Select a year to see what changed — and what stayed true.', 'कंप्यूटिंग आपके सामने की मशीन और दूर के सर्वर के बीच झूलती रहती है। जानने के लिए कोई साल चुनें कि क्या बदला — और क्या सच रहा।')}
        </p>

        <div className="bp-history" role="tablist" aria-label="Local computing history">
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
              <span className="bp-history__tag">{item.tag}</span>
            </button>
          ))}
        </div>

        <div className="bp-history__detail" id="history-detail" role="tabpanel" aria-live="polite">
          <div className="bp-history__head">
            <span className="bp-history__stamp">{milestone.year} · {milestone.tag}</span>
            <h3>{milestone.title}</h3>
          </div>
          <p>{milestone.body}</p>
          <p className="bp-history__lesson"><span aria-hidden="true">▸</span> {milestone.lesson}</p>
        </div>
      </div>
    </section>
  )
}
