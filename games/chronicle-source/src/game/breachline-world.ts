import * as THREE from 'three'
import type { OperatorSkin } from './skins'

export type EnemyKind = 'scout' | 'raider' | 'brute' | 'warden'
export type WeaponId = 'carbine' | 'scattergun'

export class BreachlineWorld {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(72, 1, 0.08, 150)
  readonly renderer: THREE.WebGLRenderer
  readonly blockers: THREE.Box3[] = []
  readonly rift: THREE.Group
  readonly viewmodel = new THREE.Group()
  muzzle!: THREE.Mesh
  private arms: THREE.MeshStandardMaterial[] = []
  private weaponBody?: THREE.Mesh
  private weaponBarrel?: THREE.Mesh
  private weapon: WeaponId = 'carbine'
  private aim = false
  private recoil = 0
  private muzzleTime = 0
  private time = 0

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    this.scene.background = new THREE.Color(0x091113)
    this.scene.fog = new THREE.FogExp2(0x111d20, 0.018)
    this.camera.position.set(0, 1.65, 23)
    this.scene.add(new THREE.HemisphereLight(0x9dbabd, 0x18201d, 1.45))
    const moon = new THREE.DirectionalLight(0xd7e9d7, 2.2)
    moon.position.set(-14, 26, 10)
    this.scene.add(moon)
    const amber = new THREE.PointLight(0xf3934e, 18, 42)
    amber.position.set(14, 8, -8)
    this.scene.add(amber)
    const teal = new THREE.PointLight(0x50d8cb, 20, 60)
    teal.position.set(-12, 8, -34)
    this.scene.add(teal)
    this.buildArena()
    this.rift = this.buildRift()
    this.scene.add(this.rift)
    this.buildViewmodel()
    this.camera.add(this.viewmodel)
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }

  private buildArena(): void {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: 0x182226, roughness: 0.96, metalness: 0.12 }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.04
    this.scene.add(floor)
    const grid = new THREE.GridHelper(80, 40, 0x35504c, 0x233338)
    grid.position.y = 0.01
    this.scene.add(grid)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x202c2e, roughness: 0.92, metalness: 0.24 })
    for (const [x, z, w, d] of [[0, -43, 88, 2], [0, 43, 88, 2], [-43, 0, 2, 88], [43, 0, 2, 88]]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 8, d), wallMat)
      wall.position.set(x, 4, z)
      this.scene.add(wall)
    }
    const layouts: Array<[number, number, number, number, number]> = [
      [-22, -4, 11, 3.2, 5], [22, -2, 11, 3.2, 5], [-10, -25, 14, 3.8, 6], [11, -27, 14, 3.8, 6],
      [-28, 22, 9, 2.8, 4], [28, 23, 9, 2.8, 4], [-2, 35, 13, 2.8, 4],
    ]
    const metal = new THREE.MeshStandardMaterial({ color: 0x354244, roughness: 0.72, metalness: 0.58 })
    const dark = new THREE.MeshStandardMaterial({ color: 0x202c30, roughness: 0.82, metalness: 0.4 })
    const hazard = new THREE.MeshStandardMaterial({ color: 0xc58b4c, roughness: 0.68, metalness: 0.35, emissive: 0x281707 })
    for (const [x, z, w, h, d] of layouts) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), metal)
      crate.position.set(x, h / 2, z)
      this.scene.add(crate)
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.15, h + 0.12, d + 0.16), dark)
        rib.position.set(x + side * (w / 2 - 0.18), h / 2, z)
        this.scene.add(rib)
      }
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 0.12, 0.06), hazard)
      stripe.position.set(x, h - 0.28, z + d / 2 + 0.04)
      this.scene.add(stripe)
      this.blockers.push(new THREE.Box3(new THREE.Vector3(x - w / 2, 0, z - d / 2), new THREE.Vector3(x + w / 2, h, z + d / 2)))
    }
    const craneMat = new THREE.MeshStandardMaterial({ color: 0x2b3838, roughness: 0.75, metalness: 0.5 })
    for (const x of [-31, 31]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 17, 0.8), craneMat)
      post.position.set(x, 8.5, -34)
      this.scene.add(post)
      const arm = new THREE.Mesh(new THREE.BoxGeometry(18, 0.65, 0.75), craneMat)
      arm.position.set(x / 2, 16.7, -34)
      this.scene.add(arm)
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.12, 9, 0.12), craneMat)
      cable.position.set(x / 2, 12, -34)
      this.scene.add(cable)
    }
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffa557 })
    for (const [x, z] of [[-34, -12], [34, 12], [-34, 28], [34, -27]]) {
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), beaconMat)
      beacon.position.set(x, 6.2, z)
      this.scene.add(beacon)
    }
  }

  private buildRift(): THREE.Group {
    const group = new THREE.Group()
    group.position.set(0, 10, -41)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.24, 12, 72), new THREE.MeshStandardMaterial({ color: 0x6de3d1, emissive: 0x127c72, emissiveIntensity: 3.4, metalness: 0.2, roughness: 0.3 }))
    group.add(ring)
    const inner = new THREE.Mesh(new THREE.TorusGeometry(5.9, 0.08, 8, 64), new THREE.MeshBasicMaterial({ color: 0x9affea }))
    group.add(inner)
    const core = new THREE.Mesh(new THREE.CircleGeometry(5.8, 48), new THREE.MeshBasicMaterial({ color: 0x123738, transparent: true, opacity: 0.52, side: THREE.DoubleSide }))
    core.position.z = -0.05
    group.add(core)
    return group
  }

  private buildViewmodel(): void {
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x263633, roughness: 0.85, metalness: 0.1 })
    const glove = new THREE.MeshStandardMaterial({ color: 0x38433d, roughness: 0.7, metalness: 0.22 })
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.27, 0.6), sleeve)
    left.position.set(-0.3, -0.34, -0.78)
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.58), sleeve)
    right.position.set(0.31, -0.36, -0.64)
    const cuffL = new THREE.Mesh(new THREE.BoxGeometry(0.225, 0.11, 0.13), glove)
    cuffL.position.set(-0.3, -0.29, -0.57)
    const cuffR = cuffL.clone()
    cuffR.position.x = 0.31
    this.viewmodel.add(left, right, cuffL, cuffR)
    this.arms = [sleeve, glove]
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.19, 0.53), new THREE.MeshStandardMaterial({ color: 0x293638, roughness: 0.42, metalness: 0.65 }))
    body.position.set(0.06, -0.19, -0.92)
    this.viewmodel.add(body)
    this.weaponBody = body
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.43, 10), new THREE.MeshStandardMaterial({ color: 0x71807a, metalness: 0.8, roughness: 0.28 }))
    barrel.rotation.x = Math.PI / 2
    barrel.position.set(0.06, -0.16, -1.35)
    this.viewmodel.add(barrel)
    this.weaponBarrel = barrel
    this.muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc7f36b, transparent: true, opacity: 0.95 }))
    this.muzzle.position.set(0.06, -0.16, -1.59)
    this.muzzle.visible = false
    this.viewmodel.add(this.muzzle)
  }

  setSkin(skin: OperatorSkin): void {
    this.arms[0].color.setHex(skin.base)
    this.arms[1].color.setHex(skin.accent)
  }

  setWeapon(id: WeaponId): void {
    this.weapon = id
    const shotgun = id === 'scattergun'
    this.weaponBody?.scale.set(shotgun ? 1.28 : 1, shotgun ? 1.18 : 1, shotgun ? 1.08 : 1)
    this.weaponBarrel?.scale.set(1, shotgun ? 1.38 : 1, 1)
    ;(this.muzzle.material as THREE.MeshBasicMaterial).color.setHex(shotgun ? 0xf29a52 : 0xc7f36b)
  }

  setAim(value: boolean): void { this.aim = value }
  kick(): void { this.recoil = Math.min(0.22, this.recoil + 0.11); this.muzzleTime = 0.055 }

  update(dt: number): void {
    this.time += dt
    this.recoil = Math.max(0, this.recoil - dt * 0.85)
    this.muzzleTime = Math.max(0, this.muzzleTime - dt)
    this.muzzle.visible = this.muzzleTime > 0
    this.muzzle.scale.setScalar(0.8 + Math.random() * 0.55)
    const targetFov = this.aim ? (this.weapon === 'carbine' ? 48 : 58) : 72
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12)
    this.camera.updateProjectionMatrix()
    const targetX = this.aim ? 0.13 : 0.02
    const targetY = this.aim ? -0.23 : -0.16
    this.viewmodel.position.x += (targetX - this.viewmodel.position.x) * Math.min(1, dt * 10)
    this.viewmodel.position.y += (targetY - this.viewmodel.position.y - this.recoil) * Math.min(1, dt * 12)
    this.viewmodel.position.z = this.weapon === 'scattergun' ? 0.1 : 0
    this.rift.rotation.z = Math.sin(this.time * 0.14) * 0.04
    this.rift.rotation.y = Math.sin(this.time * 0.11) * 0.06
  }

  resolve(position: THREE.Vector3, radius = 0.42): void {
    position.x = THREE.MathUtils.clamp(position.x, -40, 40)
    position.z = THREE.MathUtils.clamp(position.z, -40, 40)
    for (const box of this.blockers) {
      const nearestX = THREE.MathUtils.clamp(position.x, box.min.x, box.max.x)
      const nearestZ = THREE.MathUtils.clamp(position.z, box.min.z, box.max.z)
      const dx = position.x - nearestX
      const dz = position.z - nearestZ
      if (dx * dx + dz * dz < radius * radius) {
        const length = Math.hypot(dx, dz) || 0.001
        position.x += (dx / length) * (radius - length)
        position.z += (dz / length) * (radius - length)
      }
    }
  }

  resize(): void {
    const width = this.canvasWidth()
    const height = this.canvasHeight()
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private canvasWidth(): number { return this.renderer.domElement.clientWidth || window.innerWidth }
  private canvasHeight(): number { return this.renderer.domElement.clientHeight || window.innerHeight }
  render(): void { this.renderer.render(this.scene, this.camera) }
  dispose(): void { this.renderer.dispose() }
}

export function createEnemyModel(kind: EnemyKind): THREE.Group {
  const group = new THREE.Group()
  const boss = kind === 'warden'
  const scale = boss ? 1.75 : kind === 'brute' ? 1.28 : kind === 'scout' ? 0.83 : 1
  group.scale.setScalar(scale)
  const colors: Record<EnemyKind, number> = { scout: 0x394741, raider: 0x51433a, brute: 0x4a3736, warden: 0x274b49 }
  const accents: Record<EnemyKind, number> = { scout: 0xe3aa5a, raider: 0xf18f4c, brute: 0xc95943, warden: 0x72f1d4 }
  const armor = new THREE.MeshStandardMaterial({ color: colors[kind], roughness: 0.7, metalness: 0.48 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x202b2b, roughness: 0.8, metalness: 0.35 })
  const glow = new THREE.MeshStandardMaterial({ color: accents[kind], emissive: accents[kind], emissiveIntensity: boss ? 2.8 : 1.35, roughness: 0.28 })
  const parts: Array<[THREE.Mesh, number, number, number]> = []
  const addBox = (material: THREE.Material, size: [number, number, number], at: [number, number, number]) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
    mesh.position.set(...at)
    group.add(mesh)
    parts.push([mesh, at[0], at[1], at[2]])
  }
  addBox(armor, [0.68, 0.95, 0.38], [0, 1.1, 0])
  addBox(trim, [0.48, 0.49, 0.4], [0, 1.88, -0.01])
  addBox(glow, [0.32, 0.12, 0.04], [0, 1.92, -0.23])
  addBox(armor, [0.78, 0.22, 0.46], [0, 1.58, 0])
  for (const side of [-1, 1]) {
    addBox(armor, [0.23, 0.76, 0.25], [side * 0.45, 1.05, 0])
    addBox(trim, [0.28, 0.78, 0.28], [side * 0.23, 0.4, 0])
    addBox(glow, [0.07, 0.24, 0.08], [side * 0.43, 1.09, -0.16])
  }
  if (boss) {
    addBox(glow, [0.24, 1.55, 0.2], [-0.73, 1.25, 0])
    addBox(glow, [0.24, 1.55, 0.2], [0.73, 1.25, 0])
    addBox(trim, [1.35, 0.24, 0.6], [0, 2.0, 0])
  }
  group.userData.parts = parts
  group.userData.glow = glow
  return group
}

export function setEnemyPhase(model: THREE.Group, phase: number): void {
  const material = model.userData.glow as THREE.MeshStandardMaterial | undefined
  if (!material) return
  const colors = [0x72f1d4, 0xffb74d, 0xff594f]
  material.color.setHex(colors[Math.max(0, Math.min(2, phase - 1))])
  material.emissive.setHex(colors[Math.max(0, Math.min(2, phase - 1))])
}
