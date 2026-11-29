import { useState } from 'react'
import './GamePage.css'

export default function GamePage() {
  const [gameVersion] = useState(() => Date.now().toString(36))

  return (
    <section className="breachline-page" aria-label="Breachline: Last Port browser game">
      <header className="breachline-page__bar">
        <a className="breachline-page__brand" href="#top" aria-label="Return to CensorisLabs home">
          <span aria-hidden="true">C</span>
          <b>CENSORISLABS</b>
        </a>
        <div className="breachline-page__title">
          <strong>BREACHLINE: LAST PORT</strong>
          <small>OFFLINE SURVIVAL FPS · EIGHT-WAVE CAMPAIGN</small>
        </div>
        <a className="breachline-page__exit" href="#top">
          BACK TO SITE <span aria-hidden="true">↗</span>
        </a>
      </header>
      <iframe
        className="breachline-page__game"
        src={`/games/chronicle/index.html?v=${gameVersion}`}
        title="Breachline: Last Port — an offline sci-fi first-person shooter"
        allow="fullscreen; gamepad; pointer-lock"
        allowFullScreen
      />
    </section>
  )
}
