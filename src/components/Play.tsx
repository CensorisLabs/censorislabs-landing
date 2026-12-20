import { useRef, useState } from 'react'

import './play.css'

const GAME_URL = '/games/sol-invictus/index.html'

export default function Play() {
  const [launched, setLaunched] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)

  return (
    <section className="play-page" aria-labelledby="play-title">
      <header className="play-page__bar">
        <a className="play-page__brand" href="/" aria-label="CensorisLabs home">
          <span aria-hidden="true">C</span> CENSORISLABS
        </a>
        <span className="play-page__label">BROWSER RPG · FIRST PLAYABLE</span>
        <a className="play-page__back" href="/">← Back to site</a>
      </header>

      {launched ? (
        <div className="play-page__session">
          <div className="play-page__session-bar">
            <h1 id="play-title">Sol Invictus</h1>
            <div className="play-page__session-actions">
              {loaded && <button className="play-page__focus" type="button" onClick={() => frame.current?.focus()}>Focus game</button>}
              <a href={GAME_URL} target="_blank" rel="noopener noreferrer">Open in new tab ↗</a>
            </div>
          </div>
          {!loaded && <p className="play-page__loading" role="status">Loading Sol Invictus…</p>}
          <iframe
            ref={frame}
            className="play-page__frame"
            src={GAME_URL}
            title="Sol Invictus — Sunward Tower"
            allow="fullscreen; pointer-lock"
            allowFullScreen
            onLoad={() => setLoaded(true)}
          />
        </div>
      ) : (
        <div className="play-page__cover">
          <div className="play-page__cover-content">
            <p className="play-page__eyebrow">CENSORISLABS / SOL INVICTUS</p>
            <h1 id="play-title">Sol Invictus<span>The Sunward Tower</span></h1>
            <p className="play-page__description">Walk the 3D halls of Sol Citadel, prepare for the tower, and face its guardians. Progress saves on this device; online accounts and shared play are being brought online.</p>
            <div className="play-page__actions">
              <button type="button" className="play-page__launch" onClick={() => setLaunched(true)}>Enter Sol Invictus <span aria-hidden="true">→</span></button>
              <a href={GAME_URL} target="_blank" rel="noopener noreferrer">Open in new tab ↗</a>
            </div>
            <p className="play-page__details">3D browser RPG <span>·</span> Local character saves <span>·</span> Tower combat</p>
          </div>
        </div>
      )}
    </section>
  )
}
