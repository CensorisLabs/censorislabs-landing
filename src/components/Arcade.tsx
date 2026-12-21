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

  const steer = (next: Dir) => {
    turn(next)
    if (!over) setRunning(true)
  }

  return (
    <section className="bp-section" id="arcade" aria-labelledby="arcade-title">
      <div className="container">
        <p className="bp-eyebrow">{t('ARCADE · LOCAL PLAY + ONLINE GUEST LEADERBOARD', 'आर्केड · लोकल खेल + ऑनलाइन गेस्ट लीडरबोर्ड')}</p>
        <h2 className="bp-title bp-title--sm" id="arcade-title">{t('Quick local loops or a deeper vault run.', 'झटपट लोकल खेल या वॉल्ट की गहरी खोज।')}</h2>
        <div className="bp-arcade">
          <div className="bp-arcade__stage" tabIndex={0} onKeyDown={onKeyDown} aria-label={t('Packet Snake game. Focus here and use arrow keys or WASD.', 'पैकेट स्नेक खेल। यहाँ फ़ोकस करें और तीर कुंजियाँ या WASD इस्तेमाल करें।')}>
            <div className="bp-arcade__hud">
              <span>{t('SCORE', 'स्कोर')} {String(score).padStart(3, '0')}</span>
              <span>{t('BEST', 'सर्वश्रेष्ठ')} {String(best).padStart(3, '0')}</span>
              <span className={running ? 'bp-online' : 'bp-offline'}>{running ? `● ${t('LOCAL LOOP', 'लोकल लूप')}` : over ? `● ${t('COLLISION', 'टकराव')}` : `● ${t('STANDBY', 'स्टैंडबाय')}`}</span>
            </div>
            <span className="sr-only" role="status" aria-live="polite">{running ? t('Game running', 'खेल चल रहा है') : over ? t('Game over. Collision.', 'खेल ख़त्म। टकराव।') : t('Game ready', 'खेल तैयार')}</span>
            <div className="bp-arcade__grid" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)` }} role="img" aria-label={`${t('Packet Snake grid', 'पैकेट स्नेक ग्रिड')}. ${t('Score', 'स्कोर')} ${score}.`}>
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
                {running ? `[ ${t('PAUSE', 'रोकें')} ]` : over ? `[ ${t('RESTART', 'फिर शुरू')} ]` : `[ ${t('START', 'शुरू')} ]`}
              </button>
              <button type="button" className="bp-btn" onClick={reset}>[ {t('RESET', 'रीसेट')} ]</button>
            </div>
          </div>

          <div className="bp-arcade__pad">
            <p className="bp-eyebrow">{t('CONTROLS', 'नियंत्रण')}</p>
            <p className="bp-arcade__help">{t('Arrow keys or WASD. Collect amber packets. Do not hit the walls or yourself. High score stays on this device.', 'तीर कुंजियाँ या WASD। एम्बर पैकेट इकट्ठा करें। दीवार या खुद से न टकराएँ। हाई स्कोर इसी डिवाइस पर रहता है।')}</p>
            <div className="bp-arcade__dpad" aria-label={t('Touch controls', 'टच नियंत्रण')}>
              <button type="button" className="bp-arcade__key bp-arcade__key--up" onClick={() => steer('up')} aria-label={t('Move up', 'ऊपर चलें')}>▲</button>
              <button type="button" className="bp-arcade__key bp-arcade__key--left" onClick={() => steer('left')} aria-label={t('Move left', 'बाएँ चलें')}>◀</button>
              <button type="button" className="bp-arcade__key bp-arcade__key--down" onClick={() => steer('down')} aria-label={t('Move down', 'नीचे चलें')}>▼</button>
              <button type="button" className="bp-arcade__key bp-arcade__key--right" onClick={() => steer('right')} aria-label={t('Move right', 'दाएँ चलें')}>▶</button>
            </div>
            <p className="bp-arcade__note">{t('Packet Snake stays on this device: its high score is stored locally, and play works offline.', 'पैकेट स्नेक इसी डिवाइस पर रहता है: इसका हाई स्कोर लोकल रूप से सेव होता है और यह ऑफ़लाइन भी चलता है।')}</p>
          </div>

          <div className="bp-arcade__pad" style={{ gridColumn: '1 / -1' }}>
            <p className="bp-eyebrow">{t('NEW EXPEDITION · SUPER DUNGEON SOURCE REMIX', 'नई मुहिम · सुपर डंजियन सोर्स रीमिक्स')}</p>
            <h3 className="bp-title bp-title--sm">{t('Cindercrypt: The Sunken Vault', 'सिंडरक्रिप्ट: डूबा हुआ वॉल्ट')}</h3>
            <p className="bp-arcade__help">{t('Descend into a browser-playable dungeon adventure. Local play remains available offline; the approved guest leaderboard needs an internet connection.', 'ब्राउज़र में खेले जाने वाले डंजियन रोमांच में उतरें। लोकल खेल ऑफ़लाइन भी उपलब्ध है; स्वीकृत गेस्ट लीडरबोर्ड के लिए इंटरनेट कनेक्शन चाहिए।')}</p>
            <div className="bp-arcade__actions">
              <a className="bp-btn bp-btn--solid" href="/games/cindercrypt/index.html">{t('[ ENTER THE VAULT ]', '[ वॉल्ट में प्रवेश करें ]')}</a>
              <span className="bp-arcade__note" style={{ borderTop: 0, paddingTop: 8 }}>{t('Browser game · Offline play available · Online guest leaderboard', 'ब्राउज़र गेम · ऑफ़लाइन खेल उपलब्ध · ऑनलाइन गेस्ट लीडरबोर्ड')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
