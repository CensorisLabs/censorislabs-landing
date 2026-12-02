import { useState } from 'react'

export default function LatencySimulator() {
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
        <p className="bp-eyebrow">MICRO-TOOL · CLOUD VS LOCAL-FIRST</p>
        <h2 className="bp-title bp-title--sm" id="latency-title">Execute one action. Watch the gap.</h2>
        <div className="bp-latency">
          <div className="bp-latency__lane">
            <span className="bp-latency__label">LOCAL-FIRST · ON-DEVICE</span>
            <div className={`bp-latency__bar ${localDone ? 'bp-latency__bar--done' : ''}`} />
            <span className="bp-latency__time">{localDone ? '0.3ms' : running ? '…' : '—'}</span>
          </div>
          <div className="bp-latency__lane">
            <span className="bp-latency__label">CLOUD-DEPENDENT · NETWORK</span>
            <div className={`bp-latency__bar bp-latency__bar--cloud ${cloudDone ? 'bp-latency__bar--done' : ''} ${cloudFailed ? 'bp-latency__bar--fail' : ''}`} />
            <span className="bp-latency__time">{cloudFailed ? 'TIMEOUT' : cloudDone ? '240ms+' : running ? '…' : '—'}</span>
          </div>
          <div className="bp-latency__controls">
            <button type="button" className="bp-btn" onClick={run} disabled={running}>
              [ EXECUTE ACTION ]
            </button>
            <label className="bp-toggle">
              <input type="checkbox" checked={cut} onChange={(e) => setCut(e.target.checked)} />
              <span>[ CUT NETWORK ]</span>
            </label>
          </div>
        </div>
      </div>
    </section>
  )
}
