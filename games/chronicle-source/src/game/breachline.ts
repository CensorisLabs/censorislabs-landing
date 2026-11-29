import * as THREE from 'three'
import { BreachlineWorld, createEnemyModel, setEnemyPhase, type EnemyKind, type WeaponId } from './breachline-world'
import { getSkin, loadEquippedSkin, saveEquippedSkin, type SkinId } from './skins'

export interface HudSnapshot {
  wave: number
  totalWaves: number
  remaining: number
  health: number
  armor: number
  ammo: number
  reserve: number
  weapon: string
  kills: number
  status: string
  aiming: boolean
  boss: boolean
  bossHealth: number
  bossMaxHealth: number
}

export interface MatchResult { won: boolean; wave: number; kills: number; seconds: number }
interface Actor {
  id: number
  kind: EnemyKind
  mesh: THREE.Group
  health: number
  maxHealth: number
  speed: number
  damage: number
  cooldown: number
  phase: number
  attackClock: number
}
interface Hooks {
  hud(snapshot: HudSnapshot): void
  state(name: 'title' | 'playing' | 'paused' | 'ended'): void
  wave(text: string): void
  hit(headshot: boolean): void
  result(result: MatchResult): void
}

const weaponData: Record<WeaponId, { name: string; mag: number; reserve: number; rate: number; reload: number; damage: number }> = {
  carbine: { name: 'R-6 CARBINE', mag: 30, reserve: 180, rate: 0.115, reload: 1.45, damage: 34 },
  scattergun: { name: 'M12 BREACHER', mag: 8, reserve: 56, rate: 0.62, reload: 1.8, damage: 15 },
}

export class BreachlineGame {
  readonly world: BreachlineWorld
  private hooks: Hooks
  private keys = new Set<string>()
  private mouseFire = false
  private aiming = false
  private active = false
  private paused = false
  private ended = false
  private player = new THREE.Vector3(0, 0, 23)
  private velocity = new THREE.Vector3()
  private yaw = 0
  private pitch = 0
  private ground = true
  private health = 100
  private armor = 100
  private lastDamage = -99
  private waveNumber = 0
  private kills = 0
  private intermission = 0
  private nextSpawn = 0
  private spawnQueue: EnemyKind[] = []
  private actors: Actor[] = []
  private nextActorId = 1
  private weapon: WeaponId = 'carbine'
  private ammo = weaponData.carbine.mag
  private reserve = weaponData.carbine.reserve
  private magazines: Record<WeaponId, number> = { carbine: weaponData.carbine.mag, scattergun: weaponData.scattergun.mag }
  private reserves: Record<WeaponId, number> = { carbine: weaponData.carbine.reserve, scattergun: weaponData.scattergun.reserve }
  private fireClock = 0
  private reloadClock = 0
  private invulnerable = 0
  private elapsed = 0
  private skin: SkinId = loadEquippedSkin()
  private ray = new THREE.Raycaster()
  private pointerChange = () => {
    if (document.pointerLockElement !== this.world.renderer.domElement && this.active && !this.paused && !this.ended) this.pause()
  }

  constructor(canvas: HTMLCanvasElement, hooks: Hooks) {
    this.world = new BreachlineWorld(canvas)
    this.hooks = hooks
    this.world.setSkin(getSkin(this.skin))
    document.addEventListener('keydown', this.keyDown)
    document.addEventListener('keyup', this.keyUp)
    document.addEventListener('pointerlockchange', this.pointerChange)
    document.addEventListener('mousemove', this.mouseMove)
    canvas.addEventListener('mousedown', this.mouseDown)
    canvas.addEventListener('mouseup', this.mouseUp)
    canvas.addEventListener('click', this.canvasClick)
    canvas.addEventListener('contextmenu', this.noMenu)
    window.addEventListener('blur', this.onBlur)
    document.addEventListener('visibilitychange', this.onVisibility)
    this.publishHud()
  }

  private keyDown = (event: KeyboardEvent) => {
    if (event.code === 'Escape' && this.active && !this.ended) {
      event.preventDefault()
      if (this.paused) this.resume()
      else this.pause()
      return
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault()
    this.keys.add(event.code)
    if (event.repeat || !this.active || this.paused || this.ended) return
    if (event.code === 'KeyR') this.beginReload()
    if (event.code === 'Digit1') this.selectWeapon('carbine')
    if (event.code === 'Digit2') this.selectWeapon('scattergun')
    if (event.code === 'KeyQ') this.selectWeapon(this.weapon === 'carbine' ? 'scattergun' : 'carbine')
  }
  private keyUp = (event: KeyboardEvent) => { this.keys.delete(event.code) }
  private mouseMove = (event: MouseEvent) => {
    if (!this.active || this.paused || document.pointerLockElement !== this.world.renderer.domElement) return
    this.yaw -= event.movementX * 0.0021
    this.pitch = THREE.MathUtils.clamp(this.pitch - event.movementY * 0.002, -1.45, 1.45)
    this.world.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
  }
  private mouseDown = (event: MouseEvent) => {
    if (!this.active || this.paused || this.ended) return
    if (event.button === 0) this.mouseFire = true
    if (event.button === 2) { this.aiming = true; this.world.setAim(true) }
  }
  private mouseUp = (event: MouseEvent) => {
    if (event.button === 0) this.mouseFire = false
    if (event.button === 2) { this.aiming = false; this.world.setAim(false) }
  }
  private canvasClick = () => {
    if (this.active && !this.paused && document.pointerLockElement !== this.world.renderer.domElement) void this.world.renderer.domElement.requestPointerLock()
  }
  private noMenu = (event: Event) => event.preventDefault()
  private onBlur = () => { if (this.active && !this.paused && !this.ended) this.pause() }
  private onVisibility = () => { if (document.hidden && this.active && !this.paused && !this.ended) this.pause() }

  start(): void {
    this.reset()
    this.active = true
    this.paused = false
    this.ended = false
    this.hooks.state('playing')
    this.beginWave(1)
    void this.world.renderer.domElement.requestPointerLock()
  }
  pause(): void {
    if (!this.active || this.paused || this.ended) return
    this.paused = true
    this.mouseFire = false
    this.aiming = false
    this.world.setAim(false)
    if (document.pointerLockElement) document.exitPointerLock()
    this.hooks.state('paused')
  }
  resume(): void {
    if (!this.active || !this.paused || this.ended) return
    this.paused = false
    this.hooks.state('playing')
    void this.world.renderer.domElement.requestPointerLock()
  }
  quit(): void {
    this.active = false
    this.paused = false
    this.ended = false
    this.actors.forEach((actor) => this.world.scene.remove(actor.mesh))
    this.actors = []
    if (document.pointerLockElement) document.exitPointerLock()
    this.hooks.state('title')
  }
  equipSkin(id: SkinId): boolean {
    this.skin = id
    this.world.setSkin(getSkin(id))
    return saveEquippedSkin(id)
  }

  private reset(): void {
    this.actors.forEach((actor) => this.world.scene.remove(actor.mesh))
    this.actors = []
    this.player.set(0, 0, 23)
    this.velocity.set(0, 0, 0)
    this.yaw = 0
    this.pitch = 0
    this.health = 100
    this.armor = 100
    this.kills = 0
    this.waveNumber = 0
    this.elapsed = 0
    this.intermission = 0
    this.spawnQueue = []
    this.weapon = 'carbine'
    this.magazines = { carbine: weaponData.carbine.mag, scattergun: weaponData.scattergun.mag }
    this.reserves = { carbine: weaponData.carbine.reserve, scattergun: weaponData.scattergun.reserve }
    this.ammo = weaponData.carbine.mag
    this.reserve = weaponData.carbine.reserve
    this.reloadClock = 0
    this.world.camera.rotation.set(0, 0, 0)
  }

  frame(delta: number): void {
    const dt = Math.min(delta, 0.05)
    this.world.update(dt)
    if (this.active && !this.paused && !this.ended) {
      this.elapsed += dt
      this.fireClock = Math.max(0, this.fireClock - dt)
      this.invulnerable = Math.max(0, this.invulnerable - dt)
      this.movePlayer(dt)
      this.stepReload(dt)
      this.stepSpawns(dt)
      this.stepEnemies(dt)
      this.stepArmor(dt)
      if (this.mouseFire) this.fire()
      this.world.camera.position.set(this.player.x, this.player.y + 1.63, this.player.z)
      this.world.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
      this.publishHud()
    }
    this.world.render()
  }

  private movePlayer(dt: number): void {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw))
    const direction = new THREE.Vector3()
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) direction.add(forward)
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) direction.sub(forward)
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) direction.add(right)
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) direction.sub(right)
    if (direction.lengthSq()) direction.normalize()
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
    const speed = (sprint ? 7.2 : 5.2) * (this.aiming ? 0.76 : 1)
    this.player.addScaledVector(direction, speed * dt)
    if (this.keys.has('Space') && this.ground) { this.velocity.y = 5.4; this.ground = false }
    this.velocity.y -= 17 * dt
    this.player.y += this.velocity.y * dt
    if (this.player.y <= 0) { this.player.y = 0; this.velocity.y = 0; this.ground = true }
    this.world.resolve(this.player)
  }

  private beginWave(number: number): void {
    this.waveNumber = number
    this.intermission = 0
    this.hooks.wave(number === 8 ? 'WARDEN SIGNATURE // THREE PHASES' : `WAVE ${number.toString().padStart(2, '0')} // INBOUND`)
    if (number < 8) {
      const count = number + 2
      for (let i = 0; i < count; i++) this.spawnQueue.push(number > 3 && i % 4 === 3 ? 'brute' : number > 1 && i % 3 === 2 ? 'scout' : 'raider')
    } else {
      this.spawnQueue.push('warden', 'scout', 'raider')
    }
    this.nextSpawn = 0.55
  }
  private stepSpawns(dt: number): void {
    if (this.spawnQueue.length) {
      this.nextSpawn -= dt
      if (this.nextSpawn <= 0) {
        const kind = this.spawnQueue.shift()!
        this.spawnEnemy(kind)
        this.nextSpawn = kind === 'warden' ? 1.1 : 0.7
      }
      return
    }
    if (this.actors.length) return
    this.intermission += dt
    if (this.intermission > 3.2) {
      if (this.waveNumber >= 8) { this.finish(true); return }
      this.beginWave(this.waveNumber + 1)
    }
  }
  private spawnEnemy(kind: EnemyKind): void {
    const mesh = createEnemyModel(kind)
    const angle = Math.random() * Math.PI * 2
    const distance = kind === 'warden' ? 30 : 22 + Math.random() * 8
    mesh.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance - 3)
    const boss = kind === 'warden'
    const hp = boss ? 1200 : kind === 'brute' ? 150 : kind === 'scout' ? 45 : 70
    const actor: Actor = { id: this.nextActorId++, kind, mesh, health: hp, maxHealth: hp, speed: boss ? 1.7 : kind === 'scout' ? 4.6 : kind === 'brute' ? 1.55 : 2.45, damage: boss ? 24 : kind === 'brute' ? 19 : kind === 'scout' ? 9 : 12, cooldown: 1 + Math.random(), phase: 1, attackClock: 0 }
    mesh.traverse((child) => { child.userData.actorId = actor.id })
    this.world.scene.add(mesh)
    this.actors.push(actor)
  }
  private stepEnemies(dt: number): void {
    const target = new THREE.Vector3(this.player.x, 0, this.player.z)
    for (const actor of this.actors) {
      const delta = target.clone().sub(actor.mesh.position)
      delta.y = 0
      const distance = delta.length()
      if (distance > 0.1) {
        actor.mesh.rotation.y = Math.atan2(-delta.x, -delta.z)
        if (distance > (actor.kind === 'warden' ? 7 : 1.8)) actor.mesh.position.addScaledVector(delta.normalize(), actor.speed * dt)
      }
      actor.attackClock -= dt
      if (actor.kind === 'warden') {
        const ratio = actor.health / actor.maxHealth
        const phase = ratio > 0.66 ? 1 : ratio > 0.32 ? 2 : 3
        if (phase !== actor.phase) { actor.phase = phase; setEnemyPhase(actor.mesh, phase); this.hooks.wave(`WARDEN PHASE ${phase} // ${phase === 3 ? 'CORE BREACH' : 'THREAT ESCALATING'}`) }
      }
      const range = actor.kind === 'warden' ? 28 : 2.15
      if (distance < range && actor.attackClock <= 0) {
        actor.attackClock = actor.kind === 'warden' ? (actor.phase === 3 ? 1.7 : 2.7) : actor.kind === 'scout' ? 1.0 : 1.5
        if (Math.random() < (actor.kind === 'warden' ? 0.82 : 0.58)) this.takeDamage(actor.damage)
      }
    }
  }
  private stepArmor(dt: number): void {
    if (performance.now() / 1000 - this.lastDamage > 5 && this.armor < 100) this.armor = Math.min(100, this.armor + dt * 7)
  }
  private takeDamage(amount: number): void {
    if (this.invulnerable > 0) return
    this.invulnerable = 0.22
    this.lastDamage = performance.now() / 1000
    const absorbed = Math.min(this.armor, amount * 0.72)
    this.armor -= absorbed
    this.health = Math.max(0, this.health - (amount - absorbed))
    if (this.health <= 0) this.finish(false)
  }

  private fire(): void {
    if (this.fireClock > 0 || this.reloadClock > 0) return
    if (this.ammo <= 0) { this.beginReload(); return }
    const data = weaponData[this.weapon]
    this.ammo -= 1
    this.fireClock = data.rate
    this.world.kick()
    const pellets = this.weapon === 'carbine' ? 1 : 7
    const spread = this.aiming ? 0.012 : this.weapon === 'carbine' ? 0.028 : 0.075
    const hits = new Map<number, { damage: number; head: boolean }>()
    for (let i = 0; i < pellets; i++) {
      const ndc = new THREE.Vector2((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread)
      if (pellets === 1) ndc.set(0, 0)
      this.ray.setFromCamera(ndc, this.world.camera)
      const meshes = this.actors.map((actor) => actor.mesh)
      const hit = this.ray.intersectObjects(meshes, true)[0]
      if (!hit) continue
      const id = Number(hit.object.userData.actorId)
      const actor = this.actors.find((item) => item.id === id)
      if (!actor) continue
      const head = hit.point.y > actor.mesh.position.y + 1.58
      const amount = this.weapon === 'carbine' ? data.damage * (head ? 1.5 : 1) : data.damage * (head ? 1.3 : 1)
      const prior = hits.get(id) ?? { damage: 0, head: false }
      hits.set(id, { damage: prior.damage + amount, head: prior.head || head })
    }
    for (const [id, shot] of hits) {
      const actor = this.actors.find((item) => item.id === id)
      if (!actor) continue
      actor.health -= shot.damage
      this.hooks.hit(shot.head)
      if (actor.health <= 0) {
        this.world.scene.remove(actor.mesh)
        this.actors = this.actors.filter((item) => item.id !== id)
        this.kills += 1
      }
    }
  }
  private beginReload(): void {
    const data = weaponData[this.weapon]
    if (this.reloadClock > 0 || this.ammo >= data.mag || this.reserve <= 0) return
    this.reloadClock = data.reload
  }
  private stepReload(dt: number): void {
    if (this.reloadClock <= 0) return
    this.reloadClock -= dt
    if (this.reloadClock <= 0) {
      const amount = Math.min(weaponData[this.weapon].mag - this.ammo, this.reserve)
      this.ammo += amount
      this.reserve -= amount
    }
  }
  private selectWeapon(id: WeaponId): void {
    if (id === this.weapon) return
    this.magazines[this.weapon] = this.ammo
    this.reserves[this.weapon] = this.reserve
    this.weapon = id
    this.ammo = this.magazines[id]
    this.reserve = this.reserves[id]
    this.reloadClock = 0
    this.world.setWeapon(id)
  }
  private finish(won: boolean): void {
    if (this.ended) return
    this.ended = true
    this.active = false
    this.paused = false
    this.mouseFire = false
    if (document.pointerLockElement) document.exitPointerLock()
    this.hooks.state('ended')
    this.hooks.result({ won, wave: this.waveNumber, kills: this.kills, seconds: Math.round(this.elapsed) })
  }
  private publishHud(): void {
    const boss = this.actors.find((actor) => actor.kind === 'warden')
    this.hooks.hud({ wave: this.waveNumber, totalWaves: 8, remaining: this.actors.length + this.spawnQueue.length, health: Math.round(this.health), armor: Math.round(this.armor), ammo: this.ammo, reserve: this.reserve, weapon: weaponData[this.weapon].name, kills: this.kills, status: this.reloadClock > 0 ? 'RELOADING' : this.intermission > 0 ? 'WAVE CLEAR' : 'HOLD THE LINE', aiming: this.aiming, boss: Boolean(boss), bossHealth: boss?.health ?? 0, bossMaxHealth: boss?.maxHealth ?? 0 })
  }
}
