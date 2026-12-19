import './GamePage.css'

export default function GamePage() {
  return (
    <section className="breachline-page" aria-labelledby="play-title">
      <h1 id="play-title" className="cl-sr-only">
        Play — Sol Invictus
      </h1>
      <header className="breachline-page__bar">
        <a className="breachline-page__brand" href="#top" aria-label="Return to CensorisLabs home">
          <span aria-hidden="true">C</span>
          <b>CENSORISLABS</b>
        </a>
        <div className="breachline-page__center">
          <div className="breachline-page__title">
            <strong>Sol Invictus</strong>
            <small>Browser RPG</small>
          </div>
        </div>
        <a className="breachline-page__exit" href="#top">
          <span aria-hidden="true">←</span> BACK TO SITE
        </a>
      </header>
      <iframe
        className="breachline-page__game"
        src="/games/fading-ember/index.html"
        title="Sol Invictus"
        allow="fullscreen; gamepad; pointer-lock"
        allowFullScreen
      />
    </section>
  )
}
