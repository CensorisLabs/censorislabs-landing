import { useState } from 'react'
import './GamePage.css'

type BrowserGame = {
  id: string
  tab: string
  title: string
  kicker: string
  src: string
  frameTitle: string
}

const GAMES: BrowserGame[] = [
  {
    id: 'fading-ember',
    tab: 'Dark Souls: Fading Ember',
    title: 'Dark Souls: Fading Ember',
    kicker: 'FAN-MADE SOULS-LIKE ACTION RPG · KEYBOARD + MOUSE',
    src: '/games/fading-ember/index.html',
    frameTitle: 'Dark Souls: Fading Ember — a fan-made souls-like action RPG',
  },
  {
    id: 'breachline',
    tab: 'Breachline: Last Port',
    title: 'Breachline: Last Port',
    kicker: 'OFFLINE SURVIVAL FPS · EIGHT-WAVE CAMPAIGN',
    src: '/games/chronicle/index.html',
    frameTitle: 'Breachline: Last Port — an offline sci-fi first-person shooter',
  },
]

const STORAGE_KEY = 'censorislabs-play-game'

function initialGameId() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved && GAMES.some((game) => game.id === saved)) return saved
  } catch {
    // private mode or blocked storage: fall through to the default game
  }
  return GAMES[0].id
}

export default function GamePage() {
  const [gameVersion] = useState(() => Date.now().toString(36))
  const [gameId, setGameId] = useState(initialGameId)
  const active = GAMES.find((game) => game.id === gameId) ?? GAMES[0]

  const selectGame = (id: string) => {
    setGameId(id)
    try {
      window.localStorage.setItem(STORAGE_KEY, id)
    } catch {
      // the switcher still works without storage
    }
  }

  return (
    <section className="breachline-page" aria-labelledby="play-title">
      <h1 id="play-title" className="cl-sr-only">
        Play — {active.title}
      </h1>
      <header className="breachline-page__bar">
        <a className="breachline-page__brand" href="#top" aria-label="Return to CensorisLabs home">
          <span aria-hidden="true">C</span>
          <b>CENSORISLABS</b>
        </a>
        <div className="breachline-page__center">
          <div className="breachline-page__title">
            <strong>{active.title}</strong>
            <small>{active.kicker}</small>
          </div>
          <nav className="play-tabs" aria-label="Choose a browser game">
            {GAMES.map((game) => (
              <button
                key={game.id}
                type="button"
                className={`play-tab${game.id === active.id ? ' is-active' : ''}`}
                aria-pressed={game.id === active.id}
                onClick={() => selectGame(game.id)}
              >
                {game.tab}
              </button>
            ))}
          </nav>
        </div>
        <a className="breachline-page__exit" href="#top">
          <span aria-hidden="true">←</span> BACK TO SITE
        </a>
      </header>
      <iframe
        key={active.id}
        className="breachline-page__game"
        src={`${active.src}?v=${gameVersion}`}
        title={active.frameTitle}
        allow="fullscreen; gamepad; pointer-lock"
        allowFullScreen
      />
    </section>
  )
}
