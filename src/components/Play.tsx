import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'

import { useLanguage } from '../i18n'
import './play.css'

const W = 1600
const H = 1000
const GAP = 11
const HEAD_R = 12
const FOOD_R = 5
const FOOD_COUNT = 150
const BEST_KEY = 'censorislabs-play-best'
const EMBER_SRC = '/games/fading-ember/index.html'

type Mode = 'bots' | 'duo'
type Phase = 'idle' | 'playing' | 'paused' | 'over'
type View = 'snake' | 'ember'
type Point = { x: number; y: number }

type Snake = {
  id: number
  name: string
  color: string
  human: boolean
  player: 1 | 2 | null
  nodes: Point[]
  angle: number
  speed: number
  turn: number
  score: number
  alive: boolean
  respawnAt: number
}

type Food = Point & { value: number }
type Row = { id: number; name: string; score: number; length: number; color: string; human: boolean; alive: boolean; rank: number }
type Best = { name: string; score: number; mode: Mode; date: string }
type Result = { mode: Mode; rows: Array<{ name: string; score: number; rank: number }> }

type Game = {
  mode: Mode
  snakes: Snake[]
  food: Food[]
  running: boolean
  paused: boolean
  over: boolean
  onOver: (result: Result) => void
}

const COLORS = ['#b7e86e', '#5ad1a5', '#67b0e8', '#e8c85a', '#e88a67', '#c78ae8', '#7fd16a', '#e86a9a']
const BOT_NAMES = ['Byte', 'Pixel', 'Nimbus', 'Vertex', 'Echo', 'Onyx', 'Quark', 'Lumen']

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function turnToward(current: number, target: number, maxStep: number) {
  const full = Math.PI * 2
  const diff = ((target - current + Math.PI) % full + full) % full - Math.PI
  return current + clamp(diff, -maxStep, maxStep)
}

function makeNodes(head: Point, angle: number, count: number): Point[] {
  const nodes: Point[] = [{ ...head }]
  for (let index = 1; index < count; index += 1) {
    nodes.push({ x: head.x - Math.cos(angle) * GAP * index, y: head.y - Math.sin(angle) * GAP * index })
  }
  return nodes
}

function createSnake(id: number, name: string, color: string, human: boolean, player: 1 | 2 | null, head: Point, angle: number, speed: number, turn: number): Snake {
  return { id, name, color, human, player, nodes: makeNodes(head, angle, 8), angle, speed, turn, score: 0, alive: true, respawnAt: 0 }
}

function randomFood(): Food {
  return {
    x: 30 + Math.random() * (W - 60),
    y: 30 + Math.random() * (H - 60),
    value: Math.random() < 0.82 ? 1 : 3,
  }
}

function spawnBot(snake: Snake) {
  const edge = Math.floor(Math.random() * 4)
  const margin = 120
  const point = edge === 0
    ? { x: margin, y: margin + Math.random() * (H - margin * 2) }
    : edge === 1
      ? { x: W - margin, y: margin + Math.random() * (H - margin * 2) }
      : edge === 2
        ? { x: margin + Math.random() * (W - margin * 2), y: margin }
        : { x: margin + Math.random() * (W - margin * 2), y: H - margin }
  const angle = Math.atan2(H / 2 - point.y, W / 2 - point.x)
  snake.nodes = makeNodes(point, angle, 8)
  snake.angle = angle
  snake.score = 0
  snake.alive = true
  snake.respawnAt = 0
}

function createGame(mode: Mode, onOver: (result: Result) => void): Game {
  const snakes: Snake[] = [
    createSnake(1, 'YOU', COLORS[0], true, 1, { x: W * 0.36, y: H * 0.5 }, 0, 205, 4.6),
  ]
  if (mode === 'duo') {
    snakes.push(createSnake(2, 'P2', COLORS[2], true, 2, { x: W * 0.64, y: H * 0.5 }, Math.PI, 205, 4.6))
  }
  for (let index = 0; index < 8; index += 1) {
    const bot = createSnake(10 + index, BOT_NAMES[index], COLORS[(index + 3) % COLORS.length], false, null, { x: 0, y: 0 }, 0, 168 + Math.random() * 14, 3.1 + Math.random() * 0.5)
    spawnBot(bot)
    snakes.push(bot)
  }
  const food: Food[] = []
  for (let index = 0; index < FOOD_COUNT; index += 1) food.push(randomFood())
  return { mode, snakes, food, running: true, paused: false, over: false, onOver }
}

function keyboardAngle(player: 1 | 2, keys: Set<string>): number | null {
  let dx = 0
  let dy = 0
  if (player === 1) {
    if (keys.has('arrowleft')) dx -= 1
    if (keys.has('arrowright')) dx += 1
    if (keys.has('arrowup')) dy -= 1
    if (keys.has('arrowdown')) dy += 1
  } else {
    if (keys.has('a')) dx -= 1
    if (keys.has('d')) dx += 1
    if (keys.has('w')) dy -= 1
    if (keys.has('s')) dy += 1
  }
  return dx === 0 && dy === 0 ? null : Math.atan2(dy, dx)
}

function botAngle(snake: Snake, game: Game): number {
  const head = snake.nodes[0]
  let vx = W / 2 - head.x
  let vy = H / 2 - head.y
  let nearest = Number.POSITIVE_INFINITY
  for (const food of game.food) {
    const distance = (food.x - head.x) ** 2 + (food.y - head.y) ** 2
    if (distance < nearest) {
      nearest = distance
      vx = food.x - head.x
      vy = food.y - head.y
    }
  }
  const margin = 170
  if (head.x < margin) vx += (margin - head.x) * 2.4
  if (head.x > W - margin) vx -= (head.x - (W - margin)) * 2.4
  if (head.y < margin) vy += (margin - head.y) * 2.4
  if (head.y > H - margin) vy -= (head.y - (H - margin)) * 2.4
  return Math.atan2(vy, vx)
}

function respawnBots(game: Game, now: number) {
  for (const snake of game.snakes) {
    if (!snake.human && !snake.alive && now >= snake.respawnAt) spawnBot(snake)
  }
}

function humanRows(game: Game): Array<{ name: string; score: number; rank: number }> {
  const ranked = [...game.snakes].sort((a, b) => b.score - a.score)
  return game.snakes
    .filter(snake => snake.human)
    .map(snake => ({ name: snake.name, score: snake.score, rank: ranked.indexOf(snake) + 1 }))
}

function killSnakes(game: Game, dying: Snake[], now: number) {
  if (dying.length === 0) return
  for (const snake of dying) {
    snake.alive = false
    snake.respawnAt = now + 2600
    for (let index = 0; index < snake.nodes.length; index += 2) {
      game.food.push({ x: snake.nodes[index].x, y: snake.nodes[index].y, value: 2 })
    }
    if (snake.human) snake.respawnAt = 0
  }
  if (game.over) return
  const humans = game.snakes.filter(snake => snake.human)
  if (humans.length > 0 && humans.every(snake => !snake.alive)) {
    game.over = true
    game.running = false
    game.onOver({ mode: game.mode, rows: humanRows(game) })
  }
}

function updateGame(game: Game, dt: number, keys: Set<string>, pointer: { x: number; y: number; active: boolean }) {
  const now = performance.now()
  respawnBots(game, now)

  for (const snake of game.snakes) {
    if (!snake.alive) continue
    const head = snake.nodes[0]
    let target = snake.angle
    if (snake.human && snake.player) {
      const fromPointer = snake.player === 1 && pointer.active
        ? Math.atan2(pointer.y - head.y, pointer.x - head.x)
        : null
      const fromKeys = keyboardAngle(snake.player, keys)
      // Keys win while they are held; otherwise the pointer steers.
      target = fromKeys ?? fromPointer ?? snake.angle
    } else {
      target = botAngle(snake, game)
    }
    snake.angle = turnToward(snake.angle, target, snake.turn * dt)
    head.x += Math.cos(snake.angle) * snake.speed * dt
    head.y += Math.sin(snake.angle) * snake.speed * dt

    for (let index = 1; index < snake.nodes.length; index += 1) {
      const previous = snake.nodes[index - 1]
      const node = snake.nodes[index]
      const dx = previous.x - node.x
      const dy = previous.y - node.y
      const distance = Math.hypot(dx, dy)
      if (distance > GAP) {
        node.x = previous.x - (dx / distance) * GAP
        node.y = previous.y - (dy / distance) * GAP
      }
    }

    for (let index = game.food.length - 1; index >= 0; index -= 1) {
      const food = game.food[index]
      if (Math.hypot(food.x - head.x, food.y - head.y) < HEAD_R + FOOD_R) {
        game.food.splice(index, 1)
        snake.score += food.value
        for (let grow = 0; grow < food.value; grow += 1) {
          if (snake.nodes.length < 95) snake.nodes.push({ ...snake.nodes[snake.nodes.length - 1] })
        }
      }
    }
    while (game.food.length < FOOD_COUNT) game.food.push(randomFood())
  }

  const dying: Snake[] = []
  for (const snake of game.snakes) {
    if (!snake.alive) continue
    const head = snake.nodes[0]
    if (head.x < HEAD_R || head.x > W - HEAD_R || head.y < HEAD_R || head.y > H - HEAD_R) {
      dying.push(snake)
      continue
    }
    let hit = false
    for (const other of game.snakes) {
      if (!other.alive || hit) continue
      const start = other === snake ? 12 : 2
      for (let index = start; index < other.nodes.length; index += 1) {
        if (Math.hypot(other.nodes[index].x - head.x, other.nodes[index].y - head.y) < HEAD_R * 0.85) {
          dying.push(snake)
          hit = true
          break
        }
      }
    }
  }
  killSnakes(game, dying, now)
}

function rowsOf(game: Game): Row[] {
  return game.snakes
    .map(snake => ({ id: snake.id, name: snake.name, score: snake.score, length: snake.nodes.length, color: snake.color, human: snake.human, alive: snake.alive, rank: 0 }))
    .sort((a, b) => b.score - a.score || b.length - a.length)
    .map((row, index) => ({ ...row, rank: index + 1 }))
}

/** Top eight, but never hide a human player behind bots. */
function visibleRows(rows: Row[]): Row[] {
  const keep = new Set(rows.filter(row => row.human).map(row => row.id))
  for (const row of rows) {
    if (keep.size >= 8) break
    keep.add(row.id)
  }
  return rows.filter(row => keep.has(row.id))
}

function drawGame(ctx: CanvasRenderingContext2D, game: Game | null) {
  ctx.fillStyle = '#0b100d'
  ctx.fillRect(0, 0, W, H)
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(183, 232, 110, 0.06)'
  for (let x = 0; x <= W; x += 50) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y <= H; y += 50) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(183, 232, 110, 0.22)'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, W - 4, H - 4)

  if (!game) return

  for (const food of game.food) {
    ctx.beginPath()
    ctx.arc(food.x, food.y, food.value > 1 ? FOOD_R + 3 : FOOD_R, 0, Math.PI * 2)
    ctx.fillStyle = food.value > 1 ? '#e8c85a' : '#9bd45f'
    ctx.fill()
  }

  for (const snake of game.snakes) {
    if (!snake.alive) continue
    for (let index = snake.nodes.length - 1; index >= 0; index -= 1) {
      const node = snake.nodes[index]
      ctx.beginPath()
      ctx.arc(node.x, node.y, index === 0 ? HEAD_R : 8, 0, Math.PI * 2)
      ctx.fillStyle = snake.color
      ctx.globalAlpha = index === 0 ? 1 : 0.85
      ctx.fill()
    }
    ctx.globalAlpha = 1
    const head = snake.nodes[0]
    const eyeOffset = 4.5
    const perpX = Math.cos(snake.angle + Math.PI / 2) * eyeOffset
    const perpY = Math.sin(snake.angle + Math.PI / 2) * eyeOffset
    ctx.fillStyle = '#0b100d'
    ctx.beginPath()
    ctx.arc(head.x + perpX, head.y + perpY, 2.6, 0, Math.PI * 2)
    ctx.arc(head.x - perpX, head.y - perpY, 2.6, 0, Math.PI * 2)
    ctx.fill()
    if (snake.human) {
      ctx.font = '600 15px Inter, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = 'rgba(237, 242, 234, 0.9)'
      ctx.fillText(snake.name, head.x, head.y - 24)
    }
  }
}

function loadBest(): Best[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(BEST_KEY) || '[]') as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is Best => Boolean(item) && typeof item === 'object' && typeof (item as Best).name === 'string' && Number.isFinite((item as Best).score))
  } catch {
    return []
  }
}

export default function Play() {
  const { t } = useLanguage()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)
  const keysRef = useRef<Set<string>>(new Set())
  const pointerRef = useRef({ x: 0, y: 0, active: false })
  const [mode, setMode] = useState<Mode>('bots')
  const [phase, setPhase] = useState<Phase>('idle')
  const [board, setBoard] = useState<Row[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const [best, setBest] = useState<Best[]>(loadBest)
  const [view, setView] = useState<View>('snake')

  const selectView = (next: View) => {
    if (next === view) return
    const game = gameRef.current
    if (view === 'snake' && game?.running && !game.paused) {
      game.paused = true
      setPhase('paused')
    }
    keysRef.current.clear()
    pointerRef.current.active = false
    setView(next)
  }

  const start = useCallback((nextMode: Mode) => {
    const game = createGame(nextMode, outcome => {
      setResult(outcome)
      setPhase('over')
      setBest(current => {
        const runs = outcome.rows.map(row => ({ name: row.name, score: row.score, mode: outcome.mode, date: new Date().toISOString().slice(0, 10) }))
        const merged = [...current, ...runs].sort((a, b) => b.score - a.score).slice(0, 8)
        try { localStorage.setItem(BEST_KEY, JSON.stringify(merged)) } catch { /* storage may be blocked */ }
        return merged
      })
    })
    gameRef.current = game
    setMode(nextMode)
    setResult(null)
    setPhase('playing')
    setBoard(rowsOf(game))
  }, [])

  const togglePause = useCallback(() => {
    const game = gameRef.current
    if (!game || !game.running) return
    game.paused = !game.paused
    setPhase(game.paused ? 'paused' : 'playing')
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    let last = performance.now()
    let boardAt = 0
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const game = gameRef.current
      if (game && game.running && !game.paused) {
        updateGame(game, dt, keysRef.current, pointerRef.current)
        if (now - boardAt > 220) {
          boardAt = now
          setBoard(rowsOf(game))
        }
      }
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
      drawGame(ctx, game)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (view !== 'snake') return
      const key = event.key.toLowerCase()
      if (gameRef.current?.running && ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault()
      keysRef.current.add(key)
      if (key === 'escape' && gameRef.current?.running && !gameRef.current.paused) togglePause()
    }
    const up = (event: KeyboardEvent) => {
      if (view !== 'snake') return
      keysRef.current.delete(event.key.toLowerCase())
    }
    const blur = () => {
      if (view !== 'snake') return
      keysRef.current.clear()
      pointerRef.current.active = false
      if (gameRef.current?.running && !gameRef.current.paused) togglePause()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [togglePause, view])

  const aim = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    pointerRef.current = {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
      active: true,
    }
  }

  const playerRows = mode === 'duo' ? 2 : 1

  return (
    <section className="section suite-page play-page" aria-labelledby="play-title">
      <div className="container">
        <a className="suite-back" href="/">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{t('PLAY · BROWSER GAMES', 'खेल · ब्राउज़र गेम्स')}</p>
        <h1 className="suite-page-title" id="play-title">{view === 'snake' ? t('Snake arena', 'स्नेक अखाड़ा') : 'Dark Souls: Fading Ember'}</h1>
        <p className="suite-lede">
          {view === 'snake'
            ? t('Steer a snake, eat, grow, and outlast eight bots. The leaderboard updates live. Two players can share one keyboard. Everything runs in this browser.', 'एक साँप चलाएँ, खाएँ, बढ़ें और आठ बॉट्स से ज़्यादा टिकें। लीडरबोर्ड लाइव अपडेट होता है। दो खिलाड़ी एक कीबोर्ड साझा कर सकते हैं। सब कुछ इसी ब्राउज़र में चलता है।')
            : t('A fan-made Dark Souls-style action RPG in 3D. Kindle the bonfire, fight through the keep and face Ilyr, the Ashbound Warden. Keyboard and mouse required.', '3D में एक फैन-मेड Dark Souls जैसा एक्शन RPG। अलाव जलाएँ, किले से लड़ें और Ilyr, the Ashbound Warden का सामना करें। कीबोर्ड और माउस ज़रूरी हैं।')}
        </p>

        <nav className="play-games" aria-label={t('Choose a game', 'गेम चुनें')}>
          <button type="button" className={`play-game ${view === 'snake' ? 'is-active' : ''}`} aria-pressed={view === 'snake'} onClick={() => selectView('snake')}>
            <b>{t('SNAKE ARENA', 'स्नेक अखाड़ा')}</b>
            <small>{t('Local snake arena · bots + 2 players', 'लोकल स्नेक अखाड़ा · बॉट + 2 खिलाड़ी')}</small>
          </button>
          <button type="button" className={`play-game ${view === 'ember' ? 'is-active' : ''}`} aria-pressed={view === 'ember'} onClick={() => selectView('ember')}>
            <b>DARK SOULS: FADING EMBER</b>
            <small>{t('Fan-made 3D souls-like · keyboard + mouse', 'फैन-मेड 3D सोल्स-लाइक · कीबोर्ड + माउस')}</small>
          </button>
        </nav>

        {view === 'snake' ? (
        <div className="play-layout">
          <div className="play-stage">
            <canvas
              ref={canvasRef}
              className="play-canvas"
              aria-label={t('Snake arena. Player one uses arrow keys or the pointer. Player two uses W A S D.', 'स्नेक अखाड़ा। खिलाड़ी एक तीर कुंजियाँ या पॉइंटर इस्तेमाल करे। खिलाड़ी दो W A S D इस्तेमाल करे।')}
              role="img"
              onPointerMove={aim}
              onPointerDown={aim}
              onPointerUp={event => { if (event.pointerType === 'touch') pointerRef.current.active = false }}
              onPointerCancel={() => { pointerRef.current.active = false }}
              onPointerLeave={() => { pointerRef.current.active = false }}
            />

            {phase === 'idle' && (
              <div className="play-overlay">
                <div className="play-card">
                  <p className="play-card__eyebrow">{t('CHOOSE A MATCH', 'मैच चुनें')}</p>
                  <div className="play-modes" role="group" aria-label={t('Match type', 'मैच प्रकार')}>
                    <button type="button" className={`play-mode ${mode === 'bots' ? 'is-active' : ''}`} aria-pressed={mode === 'bots'} onClick={() => setMode('bots')}>
                      <b>{t('SOLO + BOTS', 'अकेले + बॉट')}</b>
                      <small>{t('You against eight bots', 'आप आठ बॉट के खिलाफ')}</small>
                    </button>
                    <button type="button" className={`play-mode ${mode === 'duo' ? 'is-active' : ''}`} aria-pressed={mode === 'duo'} onClick={() => setMode('duo')}>
                      <b>{t('2 PLAYERS + BOTS', '2 खिलाड़ी + बॉट')}</b>
                      <small>{t('Shared keyboard, same arena', 'एक कीबोर्ड, एक अखाड़ा')}</small>
                    </button>
                  </div>
                  <button type="button" className="bp-btn bp-btn--solid play-start" onClick={() => start(mode)}>{t('ENTER ARENA', 'अखाड़े में जाएँ')}</button>
                  <p className="play-hint">{t('No account, no server, no network play. The leaderboard is this match only.', 'कोई खाता नहीं, कोई सर्वर नहीं, कोई नेटवर्क खेल नहीं। लीडरबोर्ड सिर्फ़ इस मैच का है।')}</p>
                </div>
              </div>
            )}

            {phase === 'paused' && (
              <div className="play-overlay">
                <div className="play-card">
                  <p className="play-card__eyebrow">{t('PAUSED', 'रुका हुआ')}</p>
                  <button type="button" className="bp-btn bp-btn--solid play-start" onClick={togglePause}>{t('RESUME', 'जारी रखें')}</button>
                  <button type="button" className="bp-btn play-start" onClick={() => start(mode)}>{t('RESTART', 'फिर शुरू करें')}</button>
                </div>
              </div>
            )}

            {phase === 'over' && result && (
              <div className="play-overlay">
                <div className="play-card play-card--result">
                  <p className="play-card__eyebrow">{t('MATCH OVER', 'मैच खत्म')}</p>
                  <ul className="play-result-list">
                    {result.rows.map(row => (
                      <li key={row.name}>
                        <span>#{row.rank}</span>
                        <b>{row.name}</b>
                        <em>{row.score}</em>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="bp-btn bp-btn--solid play-start" onClick={() => start(result.mode)}>{t('RUN IT AGAIN', 'फिर खेलें')}</button>
                  <button type="button" className="bp-btn play-start" onClick={() => { gameRef.current = null; setPhase('idle') }}>{t('CHANGE MODE', 'मोड बदलें')}</button>
                </div>
              </div>
            )}
          </div>

          <aside className="play-side">
            <div className="play-panel">
              <div className="play-panel__head">
                <h2>{t('LIVE LEADERBOARD', 'लाइव लीडरबोर्ड')}</h2>
                {phase === 'playing' && <button type="button" className="play-pause" onClick={togglePause}>{t('PAUSE', 'रोकें')}</button>}
              </div>
              {board.length === 0 ? (
                <p className="play-empty">{t('Start a match to see the ranking.', 'रैंकिंग देखने के लिए मैच शुरू करें।')}</p>
              ) : (
                <ol className="play-board">
                  {visibleRows(board).map(row => (
                    <li key={row.id} className={row.human ? 'is-human' : ''}>
                      <span className="play-board__rank">{row.rank}</span>
                      <span className="play-board__dot" style={{ background: row.color }} aria-hidden="true" />
                      <span className="play-board__name">{row.name}</span>
                      <span className="play-board__score">{row.score}</span>
                      <span className={row.alive ? 'play-board__state' : 'play-board__state is-out'}>{row.alive ? t('LIVE', 'लाइव') : t('OUT', 'आउट')}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="play-panel">
              <h2>{t('CONTROLS', 'नियंत्रण')}</h2>
              <ul className="play-controls">
                <li><b>{t('P1', 'खिलाड़ी 1')}</b> {t('Arrow keys, or move the pointer', 'तीर कुंजियाँ, या पॉइंटर चलाएँ')}</li>
                <li><b>{t('P2', 'खिलाड़ी 2')}</b> W A S D</li>
                <li><b>{t('Pause', 'रोकें')}</b> Esc</li>
                <li>{t('Hitting a wall, yourself or another snake ends your run.', 'दीवार, खुद या दूसरे साँप से टकराने पर आपका रन खत्म होता है।')}</li>
              </ul>
            </div>

            <div className="play-panel">
              <h2>{t('YOUR BEST RUNS', 'आपके सर्वश्रेष्ठ रन')}</h2>
              {best.length === 0 ? (
                <p className="play-empty">{t('Finish a run to save a local best.', 'स्थानीय सर्वश्रेष्ठ सहेजने के लिए एक रन पूरा करें।')}</p>
              ) : (
                <ol className="play-best">
                  {best.map((run, index) => (
                    <li key={`${run.date}-${run.name}-${index}`}>
                      <span>{run.score}</span>
                      <b>{run.name}</b>
                      <small>{run.mode === 'duo' ? t('2 players', '2 खिलाड़ी') : t('solo', 'अकेले')} · {run.date}</small>
                    </li>
                  ))}
                </ol>
              )}
              <p className="play-hint">{t('Saved on this device only. Clear site data to remove it.', 'सिर्फ़ इस डिवाइस पर सहेजा गया। हटाने के लिए साइट डेटा साफ़ करें।')}</p>
            </div>

            <p className="play-count">{t('Players in arena', 'अखाड़े में खिलाड़ी')}: {playerRows + 8}</p>
          </aside>
        </div>
        ) : (
        <div className="play-layout">
          <div className="play-stage play-stage--ember">
            <iframe
              className="play-frame"
              src={EMBER_SRC}
              title={t('Dark Souls: Fading Ember — a fan-made souls-like action RPG', 'Dark Souls: Fading Ember — एक फैन-मेड सोल्स-लाइक एक्शन RPG')}
              allow="fullscreen; gamepad; pointer-lock"
              allowFullScreen
            />
          </div>

          <aside className="play-side">
            <div className="play-panel">
              <div className="play-panel__head">
                <h2>{t('START PLAYING', 'खेलना शुरू करें')}</h2>
              </div>
              <p className="play-hint">{t('Click inside the game to capture the mouse. Press Esc to release it and pause. If pointer lock is blocked, open the game in its own tab.', 'माउस पकड़ने के लिए गेम के अंदर क्लिक करें। छोड़ने और रोकने के लिए Esc दबाएँ। पॉइंटर लॉक ब्लॉक हो तो गेम को नए टैब में खोलें।')}</p>
              <a className="bp-btn bp-btn--solid play-start play-ember-link" href={EMBER_SRC} target="_blank" rel="noreferrer">{t('OPEN IN NEW TAB ↗', 'नए टैब में खोलें ↗')}</a>
            </div>

            <div className="play-panel">
              <h2>{t('CONTROLS', 'नियंत्रण')}</h2>
              <ul className="play-controls">
                <li><b>W A S D</b> {t('Move', 'चलें')}</li>
                <li><b>Mouse</b> {t('Look', 'देखें')}</li>
                <li><b>LMB / RMB</b> {t('Light / heavy attack', 'हल्का / भारी हमला')}</li>
                <li><b>Shift</b> {t('Block with shield', 'ढाल से रोकें')} · <b>Space</b> {t('Roll', 'रोल करें')}</li>
                <li><b>C</b> {t('Dodge step', 'डॉज स्टेप')} · <b>X</b> {t('Slide', 'स्लाइड')} · <b>R</b> {t('Parry', 'पैरी')}</li>
                <li><b>F</b> {t('Drink Estus', 'एस्टस पिएँ')} · <b>Q</b> {t('Lock on', 'लॉक ऑन')}</li>
                <li><b>E</b> {t('Interact', 'इंटरैक्ट')} · <b>Esc</b> {t('Pause', 'रोकें')}</li>
              </ul>
            </div>

            <div className="play-panel">
              <h2>{t('ABOUT THIS GAME', 'इस गेम के बारे में')}</h2>
              <p className="play-hint">{t('A fan-made Dark Souls-style action RPG. Rest at the bonfire to save, spend souls on upgrades, clear four rooms and defeat Ilyr, the Ashbound Warden. Progress saves in this browser only.', 'एक फैन-मेड Dark Souls जैसा एक्शन RPG। सहेजने के लिए अलाव पर आराम करें, अपग्रेड पर आत्माएँ खर्च करें, चार कमरे पार करें और Ilyr, the Ashbound Warden को हराएँ। प्रगति सिर्फ़ इसी ब्राउज़र में सहेजी जाती है।')}</p>
              <p className="play-hint play-credit">Crusader model: “Great Helm Knight” by vinish.dev (CC BY 4.0), recoloured and modified for this game.</p>
            </div>

            <p className="play-count">{t('No account · No server · No telemetry', 'कोई खाता नहीं · कोई सर्वर नहीं · कोई टेलीमेट्री नहीं')}</p>
          </aside>
        </div>
        )}
      </div>
    </section>
  )
}
