import { useState } from 'react'

import { useLanguage } from '../i18n'

export default function LatencySimulator() {
  const { t } = useLanguage()
  const [cut, setCut] = useState(false)
  const [running, setRunning] = useState(false)
  const [localDone, setLocalDone] = useState(false)
  const [cloudDone, setCloudDone] = useState(false)
  const [cloudFailed, setCloudFailed] = useState(false)

  const run = () => {
    setRunning(true)
    setLocalDone(false)
    setCloudDone(false)
    setCloudFailed(false)
    setTimeout(() => setLocalDone(true), 60)
    if (cut) {
      setTimeout(() => setCloudFailed(true), 300)
      setTimeout(() => setRunning(false), 320)
    } else {
      setTimeout(() => setCloudDone(true), 900)
      setTimeout(() => setRunning(false), 920)
    }
  }

  return (
    <section className="bp-section bp-section--tight" id="latency" aria-labelledby="latency-title">
      <div className="container">
        <p className="bp-eyebrow">{t('MICRO-TOOL · CLOUD VS LOCAL-FIRST', 'माइक्रो-टूल · क्लाउड बनाम लोकल-फ़र्स्ट')}</p>
        <h2 className="bp-title bp-title--sm" id="latency-title">{t('Execute one action. Watch the gap.', 'एक क्रिया चलाएँ। अंतर देखें।')}</h2>
        <div className="bp-latency">
          <div className="bp-latency__lane">
            <span className="bp-latency__label">{t('LOCAL-FIRST · ON-DEVICE', 'लोकल-फ़र्स्ट · डिवाइस पर')}</span>
            <div className={`bp-latency__bar ${localDone ? 'bp-latency__bar--done' : ''}`} />
            <span className="bp-latency__time">{localDone ? '0.3ms' : running ? '…' : '—'}</span>
          </div>
          <div className="bp-latency__lane">
            <span className="bp-latency__label">{t('CLOUD-DEPENDENT · NETWORK', 'क्लाउड-निर्भर · नेटवर्क')}</span>
            <div className={`bp-latency__bar bp-latency__bar--cloud ${cloudDone ? 'bp-latency__bar--done' : ''} ${cloudFailed ? 'bp-latency__bar--fail' : ''}`} />
            <span className="bp-latency__time">{cloudFailed ? t('TIMEOUT', 'टाइमआउट') : cloudDone ? '240ms+' : running ? '…' : '—'}</span>
          </div>
          <div className="bp-latency__controls">
            <button type="button" className="bp-btn" onClick={run} disabled={running}>
              [ {t('EXECUTE ACTION', 'क्रिया चलाएँ')} ]
            </button>
            <label className="bp-toggle">
              <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} />
              <span>[ {t('CUT NETWORK', 'नेटवर्क काटें')} ]</span>
            </label>
          </div>
        </div>
      </div>
    </section>
  )
}
