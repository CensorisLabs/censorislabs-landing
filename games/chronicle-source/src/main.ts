import './styles/breachline.css'
import { BreachlineGame } from './game/breachline'
import { BreachlineUI } from './ui/breachline-ui'
import type { SkinId } from './game/skins'

const canvas = document.querySelector<HTMLCanvasElement>('#game')
const root = document.querySelector<HTMLElement>('#ui')
if (!canvas || !root) throw new Error('Breachline canvas or interface root is missing')

let game!: BreachlineGame
const ui = new BreachlineUI(root, {
  start: () => game.start(),
  resume: () => game.resume(),
  quit: () => game.quit(),
  equipSkin: (id: SkinId) => game.equipSkin(id),
})
game = new BreachlineGame(canvas, {
  hud: (snapshot) => ui.updateHud(snapshot),
  state: (state) => ui.setState(state),
  wave: (text) => ui.wave(text),
  hit: (headshot) => ui.hit(headshot),
  result: (result) => ui.results(result),
})

let previous = performance.now()
function animate(now: number): void {
  const dt = Math.min(0.05, (now - previous) / 1000)
  previous = now
  game.frame(dt)
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
window.addEventListener('beforeunload', () => game.world.dispose(), { once: true })
