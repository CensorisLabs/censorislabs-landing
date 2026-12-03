import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'

import { useLanguage } from '../i18n'

const GRID = 14
const START = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }]
type Dir = 'up' | 'down' | 'left' | 'right'
const DELTA: Record<Dir, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

function randomFood(snake: { x: number; y: number }[]) {
  const free: { x: number; y: number }[] = []
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      if (!snake.some(cell => cell.x === x && cell.y === y)) free.push({ x, y })
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? { x: 0, y: 0 }
}

export default function Arcade() {
  const { t } = useLanguage()
  const [snake, setSnake] = useState(START)
  const [food, setFood] = useState({ x: 10, y: 7 })
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('censorislabs-arcade-best') || 0))
  const [running, setRunning] = useState(false)
  const [over, setOver] = useState(false)
  const dir = useRef<Dir>('right')
  const queued = useRef<Dir>('right')

  const reset = useCallback(() => {
    setSnake(START)
    setFood({ x: 10, y: 7 })
    setScore(0)
    setRunning(false)
    setOver(false)
    dir.current = 'right'
    queued.current = 'right'
  }, [])

  const turn = useCallback((next: Dir) => {
    const opposite: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
    if (opposite[next] !== dir.current) queued.current = next
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      dir.current = queued.current
      setSnake(current => {
        const head = current[0]
        const step = DELTA[dir.current]
        const next = { x: head.x + step.x, y: head.y + step.y }
        if (next.x < 0 || next.y < 0 || next.x >= GRID || next.y >= GRID || current.some(cell => cell.x === next.x && cell.y === next.y)) {
          setRunning(false)
          setOver(true)
          return current
        }
        const ate = next.x === food.x && next.y === food.y
        const grown = [next, ...current]
        if (!ate) grown.pop()
        if (ate) {
          setScore(value => {
            const nextScore = value + 1
            setBest(prev => Math.max(prev, nextScore))
            return nextScore
          })
          setFood(randomFood(grown))
        }
        return grown
      })
    }, 140)
    return () => window.clearInterval(timer)
  }, [running, food])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const key = event.key.toLowerCase()
    const map: Record<string, Dir> = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }
    if (map[key]) {
      event.preventDefault()
      turn(map[key])
      if (!over) setRunning(true)
    }
  }

  useEffect(() => {
    localStorage.setItem('censorislabs-arcade-best', String(best))
  }, [best])

  const start = () => {
    if (over) reset()
    setRunning(true)
  }

  return (
    <section className="bp-section" id="arcade" aria-labelledby="arcade-title">
      <div className="container">
        <p className="bp-eyebrow">{t('OFFLINE ARCADE · PACKET SNAKE', 'ऑफ़लाइन आर्केड · पैकेट स्नेक')}</p>
        <h2 className="bp-title bp-title--sm" id="arcade-title">{t('A small game that never asks for a connection.', 'एक छोटा खेल जो कभी कनेक्शन नहीं माँगता।')}</h2>
        <div className="bp-arcade">
          <div className="bp-arcade__stage" tabIndex={0} onKeyDown={onKeyDown} aria-label="Packet Snake game. Focus here and use arrow keys or WASD.">
            <div className="bp-arcade__hud">
              <span>SCORE {String(score).padStart(3, '0')}</span>
              <span>BEST {String(best).padStart(3, '0')}</span>
              <span className={running ? 'bp-online' : 'bp-offline'}>{running ? '● LOCAL LOOP' : over ? '● COLLISION' : '● STANDBY'}</span>
            </div>
            <div className="bp-arcade__grid" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)` }} role="img" aria-label={`Packet Snake grid. Score ${score}.`}>
              {Array.from({ length: GRID * GRID }, (_, index) => {
                const x = index % GRID
                const y = Math.floor(index / GRID)
                const isHead = snake[0]?.x === x && snake[0]?.y === y
                const isBody = !isHead && snake.some(cell => cell.x === x && cell.y === y)
                const isFood = food.x === x && food.y === y
                return <span key={index} className={`bp-arcade__cell ${isHead ? 'bp-arcade__cell--head' : ''} ${isBody ? 'bp-arcade__cell--body' : ''} ${isFood ? 'bp-arcade__cell--food' : ''}`} />
              })}
            </div>
            <div className="bp-arcade__actions">
              <button type="button" className="bp-btn bp-btn--solid" onClick={running ? () => setRunning(false) : start}>
                {running ? '[ PAUSE ]' : over ? '[ RESTART ]' : '[ START ]'}
              </button>
              <button type="button" className="bp-btn" onClick={reset}>[ RESET ]</button>
            </div>
          </div>

          <div className="bp-arcade__pad">
            <p className="bp-eyebrow">CONTROLS</p>
            <p className="bp-arcade__help">Arrow keys or WASD. Collect amber packets. Do not hit the walls or yourself. High score stays on this device.</p>
            <div className="bp-arcade__dpad" aria-label="Touch controls">
              <button type="button" className="bp-arcade__key bp-arcade__key--up" onClick={() => turn('up')} aria-label="Move up">▲</button>
              <button type="button" className="bp-arcade__key bp-arcade__key--left" onClick={() => turn('left')} aria-label="Move left">◀</button>
              <button type="button" className="bp-arcade__key bp-arcade__key--down" onClick={() => turn('down')} aria-label="Move down">▼</button>
              <button type="button" className="bp-arcade__key bp-arcade__key--right" onClick={() => turn('right')} aria-label="Move right">▶</button>
            </div>
            <p className="bp-arcade__note">No ads. No sign-in. No telemetry. The score is a localStorage string and nothing else.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
