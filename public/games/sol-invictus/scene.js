import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const canvas = document.querySelector('#world-scene')
if (canvas) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#090b0e')
  scene.fog = new THREE.FogExp2('#11120f', 0.035)
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90)
  camera.position.set(0, 4.5, 14)
  camera.lookAt(0, 1.4, 0)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(localStorage.getItem('sol-invictus-low-graphics') === 'true' ? 1 : Math.min(devicePixelRatio || 1, 1.5))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.35
  const world = new THREE.Group()
  scene.add(world)
  const citadel = new THREE.Group()
  const moonveil = new THREE.Group()
  const towerRealm = new THREE.Group()
  world.add(citadel, moonveil, towerRealm)
  localStorage.setItem('sol-invictus-region', localStorage.getItem('sol-invictus-region') || 'citadel')
  let activeRegion = localStorage.getItem('sol-invictus-region')
  moonveil.visible = activeRegion === 'forest'
  towerRealm.visible = activeRegion === 'tower'
  citadel.visible = activeRegion === 'citadel'
  const forestGround = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ color: '#27352a', roughness: 1 }))
  forestGround.rotation.x = -Math.PI / 2
  forestGround.position.y = -0.08
  forestGround.receiveShadow = true
  moonveil.add(forestGround)
  let activeGround = forestGround
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#302b22', roughness: 1, flatShading: true })
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#253b2c', roughness: 1, flatShading: true })
  for (let i = 0; i < 36; i++) {
    const angle = i * 2.399, radius = 14 + (i % 6) * 2.2
    const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 4 + (i % 4) * 0.55, 6), trunkMat)
    trunk.position.set(x, 2.5, z); trunk.castShadow = true; moonveil.add(trunk)
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 + (i % 3) * 0.2, 1), canopyMat)
    crown.position.set(x, 4.6 + (i % 3) * 0.25, z); crown.scale.y = 1.18; crown.castShadow = true; moonveil.add(crown)
  }
  const trail = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 46), new THREE.MeshStandardMaterial({ color: '#514638', roughness: 1 }))
  trail.rotation.x = -Math.PI / 2; trail.position.set(-1, -0.025, -7); trail.rotation.z = -0.12; moonveil.add(trail)
  const forestMoon = new THREE.DirectionalLight('#c1d9b6', 2.3)
  forestMoon.position.set(-5, 10, 2); moonveil.add(forestMoon)
  const playerRig = new THREE.Group()
  world.add(playerRig)
  const fallbackPlayer = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.1, 3, 8), new THREE.MeshStandardMaterial({ color: '#9b7a4b', roughness: 0.9, flatShading: true }))
  fallbackPlayer.position.y = 0.9
  playerRig.add(fallbackPlayer)
  const avatarGear=new THREE.Group();playerRig.add(avatarGear)
  const playerAnimator={mixer:null,actions:new Map(),current:''}
  let avatarWeaponRig=null,avatarShieldRig=null
  const playPlayerAnimation=name=>{if(playerAnimator.current===name)return;const next=playerAnimator.actions.get(name.toLowerCase());if(!next)return;const previous=playerAnimator.actions.get(playerAnimator.current.toLowerCase());next.reset().fadeIn(.16).play();if(previous)previous.fadeOut(.16);playerAnimator.current=name}
  const syncAvatarGear=profile=>{
    avatarGear.clear();avatarWeaponRig=null;avatarShieldRig=null;if(!profile)return
    const owned=Array.isArray(profile.armory)?profile.armory:[],equipped=profile.equipped||{},find=slot=>owned.find(item=>item.id===equipped[slot]),weapon=find('weapon'),shield=find('shield'),armor=find('armor')
    const palette={Varangian:'#a8a39a',Sasanian:'#c59a4e',French:'#8e9baa',Chinese:'#8b6c43'}
    const gradeTint={Common:'#b5aa91',Uncommon:'#7fc49a',Rare:'#75a9e8',Epic:'#bf8fe8',Legendary:'#e5bd62',Mythic:'#ef8294'}
    const metal=new THREE.MeshStandardMaterial({color:weapon?(gradeTint[weapon.grade]||palette[weapon.family]||'#b8b2a3'):'#b8b2a3',metalness:.62,roughness:.35,flatShading:true})
    const trim=new THREE.MeshStandardMaterial({color:palette[armor?.family||shield?.family]||'#b9954c',metalness:.45,roughness:.5,flatShading:true})
    const clothColor=profile.equippedLook==='Ashen Vow'?'#733d36':profile.equippedLook==='Sun-Eater Gold'?'#a97936':profile.equippedLook==='Moonveil Lacquer'?'#416a58':'#4b3b2a'
    if(armor){
      const shell=new THREE.Mesh(new THREE.DodecahedronGeometry(.4,1),new THREE.MeshStandardMaterial({color:palette[armor.family]||'#72746d',metalness:.32,roughness:.67,flatShading:true}));shell.position.set(0,1.26,.24);shell.scale.set(.88,1.12,.48);shell.castShadow=true;avatarGear.add(shell)
      for(const side of [-1,1]){const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.2,7,6),trim);shoulder.position.set(side*.36,1.52,.12);shoulder.scale.set(1,.72,1.1);shoulder.castShadow=true;avatarGear.add(shoulder)}
      if(/mail|lamellar|scale/i.test(armor.kind+' '+armor.name)){for(let row=0;row<4;row++)for(let col=0;col<5;col++){const plate=new THREE.Mesh(new THREE.BoxGeometry(.105,.07,.035),row%2?trim:metal);plate.position.set((col-2)*.115,1.02+row*.13,.43-Math.abs(col-2)*.012);plate.castShadow=true;avatarGear.add(plate)}}
      const cape=new THREE.Mesh(new THREE.PlaneGeometry(.72,1.15,1,2),new THREE.MeshStandardMaterial({color:clothColor,side:THREE.DoubleSide,roughness:.9,flatShading:true}));cape.position.set(0,1.08,-.19);cape.rotation.x=-.12;avatarGear.add(cape)
    }
    if(weapon){
      const hand=new THREE.Group();hand.position.set(.52,.78,.2);hand.rotation.z=-.16;avatarGear.add(hand);avatarWeaponRig=hand
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.38,6),new THREE.MeshStandardMaterial({color:'#63462f',roughness:.9,flatShading:true}));shaft.position.y=.06;hand.add(shaft)
      const guard=new THREE.Mesh(new THREE.BoxGeometry(.34,.055,.1),trim);guard.position.y=.25;hand.add(guard)
      if(/axe|poleaxe|spear|ge/i.test(weapon.kind)){
        const long=new THREE.Mesh(new THREE.CylinderGeometry(.025,.04,/axe|poleaxe/i.test(weapon.kind)?1.05:1.32,6),new THREE.MeshStandardMaterial({color:'#674b31',roughness:.88,flatShading:true}));long.position.y=.74;hand.add(long)
        if(/axe|poleaxe/i.test(weapon.kind)){const head=new THREE.Mesh(new THREE.DodecahedronGeometry(.2,0),metal);head.position.set(.1,1.24,0);head.scale.set(1.2,1,.48);hand.add(head);if(weapon.kind==='poleaxe'){const spike=new THREE.Mesh(new THREE.ConeGeometry(.07,.32,5),trim);spike.position.set(0,1.5,0);hand.add(spike)}}else{const tip=new THREE.Mesh(new THREE.ConeGeometry(.085,.32,5),metal);tip.position.y=1.52;hand.add(tip);if(weapon.kind==='ge'){const hook=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.08),trim);hook.position.set(.1,1.3,0);hand.add(hook)}}
      }else{
        const bladeShape=new THREE.Shape();bladeShape.moveTo(-.09,.26);bladeShape.lineTo(.09,.26);bladeShape.lineTo(.075,.9);bladeShape.lineTo(0,1.08);bladeShape.lineTo(-.075,.9);bladeShape.closePath();const blade=new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape,{depth:.045,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.015,bevelThickness:.012}),metal);blade.position.z=-.02;hand.add(blade);if(weapon.kind==='dao'){blade.rotation.z=.12;blade.scale.x=1.2}else if(weapon.kind==='jian'){blade.scale.x=.72}
      }
      const pommel=new THREE.Mesh(new THREE.SphereGeometry(.07,6,5),trim);pommel.position.y=-.15;hand.add(pommel)
    }
    if(shield){
      const guard=new THREE.Group();guard.position.set(-.5,1.08,.26);avatarGear.add(guard);avatarShieldRig=guard
      const shape=new THREE.Shape();if(shield.kind==='round'){shape.absarc(0,0,.34,0,Math.PI*2,false)}else if(shield.kind==='heater'){shape.moveTo(-.3,.36);shape.lineTo(.3,.36);shape.lineTo(.25,-.12);shape.lineTo(0,-.46);shape.lineTo(-.25,-.12);shape.closePath()}else{shape.moveTo(-.3,.36);shape.quadraticCurveTo(0,.46,.3,.36);shape.lineTo(.26,-.2);shape.lineTo(0,-.5);shape.lineTo(-.26,-.2);shape.closePath()}
      const face=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.09,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.035,bevelThickness:.025}),new THREE.MeshStandardMaterial({color:palette[shield.family]||'#725c43',metalness:.24,roughness:.65,flatShading:true}));guard.add(face)
      const boss=new THREE.Mesh(new THREE.SphereGeometry(.105,7,5),trim);boss.position.z=.13;guard.add(boss)
      const stripe=new THREE.Mesh(new THREE.BoxGeometry(.045,.55,.035),trim);stripe.position.z=.1;guard.add(stripe)
    }
  }
  const readAvatarGear=()=>{try{syncAvatarGear(JSON.parse(localStorage.getItem('sol-invictus-character-v1'))||{})}catch{syncAvatarGear({})}}
  readAvatarGear();document.addEventListener('sol-equipment-changed',event=>syncAvatarGear(event.detail||{}));document.addEventListener('sol-profile-dirty',readAvatarGear);document.addEventListener('sol-profile-load',event=>syncAvatarGear(event.detail||{}))
  const visitors = new Map()
  let catGroup=null

  scene.add(new THREE.HemisphereLight('#8792a0', '#19130d', 2.1))
  const moon = new THREE.DirectionalLight('#aeb9cc', 3.2)
  moon.position.set(-8, 12, 7)
  moon.castShadow = true
  moon.shadow.mapSize.set(1024, 1024)
  scene.add(moon)

  const stone = new THREE.MeshStandardMaterial({ color: '#343638', roughness: 0.96, flatShading: true })
  const darkStone = new THREE.MeshStandardMaterial({ color: '#202326', roughness: 1, flatShading: true })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70, 32, 32), new THREE.MeshStandardMaterial({ color: '#20221f', roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.08
  ground.receiveShadow = true
  citadel.add(ground)
  if (activeRegion === 'citadel') activeGround = ground

  const box = (x, y, z, sx, sy, sz, material = stone) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    citadel.add(mesh)
    return mesh
  }
  const pillar = (x, z, height) => {
    box(x, height / 2, z, 0.9, height, 0.9, darkStone)
    box(x, height + 0.18, z, 1.25, 0.34, 1.25, stone)
    box(x, 0.35, z, 1.4, 0.7, 1.4, stone)
  }

  // A broken cloister gives the plaza the same ruined scale as the earlier game.
  for (let i = -3; i <= 3; i++) {
    pillar(i * 3.1, -5.8, 4.1 + (i % 2) * 0.55)
    if (Math.abs(i) > 0) box(i * 3.1, 4.25, -5.8, 3.2, 0.55, 0.9, stone)
    if (i !== 0) pillar(i * 3.1, 5.4, 3.8)
    if (i < 3) {
      box(-11.5, 2.2, i * 2.3, 0.9, 4.5, 2.5, darkStone)
      box(11.5, 2.1, i * 2.3, 0.9, 4.2, 2.5, darkStone)
    }
  }
  // Low-poly rubble catches the torch light around the courtyard.
  for (let i = 0; i < 26; i++) {
    const angle = i * 2.399
    const radius = 7 + (i % 5) * 1.05
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 4) * 0.18, 0), i % 3 ? stone : darkStone)
    rock.position.set(Math.cos(angle) * radius, 0.25, Math.sin(angle) * radius)
    rock.rotation.set(i * 0.37, i * 0.72, i * 0.21)
    rock.scale.y = 0.55
    rock.castShadow = true
    citadel.add(rock)
  }
  // A small sun altar gives the lobby a recognizable gathering landmark.
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.2, 0.8, 8), stone)
  altar.position.set(0, 0.35, 0.5)
  altar.castShadow = true
  altar.receiveShadow = true
  citadel.add(altar)
  const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshBasicMaterial({ color: '#f1a44d' }))
  flame.position.set(0, 1.1, 0.5)
  citadel.add(flame)
  const fireLight = new THREE.PointLight('#f28a3a', 22, 11, 2)
  fireLight.position.set(0, 2.4, 0.5)
  citadel.add(fireLight)
  for (const x of [-8, 8]) for (const z of [-4.8, 4.6]) {
    box(x, 1.35, z, 0.16, 2.7, 0.16, darkStone)
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.28, 6), stone)
    bowl.position.set(x, 2.78, z)
    citadel.add(bowl)
    const torch = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ color: '#db7d37' }))
    torch.position.set(x, 3.1, z)
    citadel.add(torch)
    const glow = new THREE.PointLight('#e5823b', 10, 7, 2)
    glow.position.set(x, 3.25, z)
    citadel.add(glow)
  }

  const loader = new GLTFLoader()
  loader.load('/games/sol-invictus/models/wayfarer.glb', gltf => {
    const character = gltf.scene
    const bounds = new THREE.Box3().setFromObject(character)
    const size = bounds.getSize(new THREE.Vector3())
    const scale = 2.2 / Math.max(size.y, 0.01)
    character.scale.setScalar(scale)
    bounds.setFromObject(character)
    const center = bounds.getCenter(new THREE.Vector3())
    // Keep the model aligned with its rig so visual position matches movement and interaction checks.
    character.position.set(-center.x, -bounds.min.y, -center.z)
    character.rotation.y = -0.12
    character.traverse(object => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true } })
    playerRig.remove(fallbackPlayer)
    playerRig.add(character)
    playerAnimator.mixer=new THREE.AnimationMixer(character)
    for(const clip of gltf.animations){const action=playerAnimator.mixer.clipAction(clip);playerAnimator.actions.set(clip.name.toLowerCase(),action)}
    playPlayerAnimation('Idle')
  }, undefined, error => console.warn('Wayfarer model could not be loaded', error))

  const resize = () => {
    const bounds = canvas.getBoundingClientRect()
    const width = Math.max(1, bounds.width), height = Math.max(1, bounds.height)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.position.z = width < 700 ? 16 : 12
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas.parentElement || document.body)
  addEventListener('resize', resize)
  resize()
  const directions = new Set()
  let moveTarget = null
  addEventListener('keydown', event => {
    const inputPaused=document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open')
    if (event.code === 'KeyF' && activeRegion==='tower' && !inputPaused) {const active=towerTargets.find(target=>target.userData.kind==='enemy'&&target.userData.activeFoe);if(active&&active.position.distanceTo(playerRig.position)<6)document.dispatchEvent(new CustomEvent('sol-world-attack',{detail:{index:active.userData.foeIndex}}));event.preventDefault();return}
    if (event.code === 'KeyE' && !inputPaused) {
      if(activeRegion==='tower'){if(towerChest&&playerRig.position.distanceTo(towerChest.position)<2.6)document.dispatchEvent(new CustomEvent('sol-world-chest-interact'));else if(plateReady&&greenPlate&&playerRig.position.distanceTo(greenPlate.position)<2.4)document.dispatchEvent(new CustomEvent('sol-world-floor-advance',{detail:{floor:towerState.floor}}));else document.dispatchEvent(new CustomEvent('sol-world-interact',{detail:{nearby:'tower'}}));event.preventDefault();return}
      if(activeRegion!=='citadel')return
      const closest = interactionTargets.filter(target=>target.parent.visible).sort((a, b) => a.parent.position.distanceTo(playerRig.position) - b.parent.position.distanceTo(playerRig.position))[0]
      if (closest && closest.parent.position.distanceTo(playerRig.position) < 3.2) {
        document.dispatchEvent(new CustomEvent('sol-npc-interact', { detail: closest.parent.userData } ))
        event.preventDefault()
      }
      return
    }
    if (!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight','ShiftLeft','ShiftRight'].includes(event.code)) return
    if (document.querySelector('input:focus,textarea:focus,select:focus')) return
    directions.add(event.code)
    if (!document.body.classList.contains('menu-open')) event.preventDefault()
  })
  addEventListener('keyup', event => directions.delete(event.code))
  addEventListener('blur', () => directions.clear())
  canvas.addEventListener('pointerdown', event => {
    if (event.target.closest('[data-service]')) return
    const bounds = canvas.getBoundingClientRect()
    const pointer = new THREE.Vector2((event.clientX - bounds.left) / bounds.width * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(pointer, camera)
    const worldHit=ray.intersectObjects(towerTargets,true)[0]
    if(worldHit){const target=worldHit.object.userData.kind==='enemy'?worldHit.object:worldHit.object.parent;if(target.userData.kind==='enemy'){if(target.position.distanceTo(playerRig.position)<6&&target.userData.activeFoe)document.dispatchEvent(new CustomEvent('sol-world-attack',{detail:{index:target.userData.foeIndex}}));else moveTarget=target.position.clone().setY(0)}else if(target.userData.kind==='chest'){if(playerRig.position.distanceTo(target.position)<4)document.dispatchEvent(new CustomEvent('sol-world-chest-interact'));else moveTarget=target.position.clone().setY(0)}return}
    const characterHit = ray.intersectObjects(interactionTargets, false)[0]
    if (characterHit) {
      document.dispatchEvent(new CustomEvent('sol-npc-interact', { detail: characterHit.object.parent.userData }))
      return
    }
    const hit = ray.intersectObject(activeGround)[0]
    if (hit) {const bound=activeRegion==='tower'?9:activeRegion==='forest'?24:8.2;moveTarget=new THREE.Vector3(THREE.MathUtils.clamp(hit.point.x,-bound,bound),0,THREE.MathUtils.clamp(hit.point.z,activeRegion==='tower'?-9:-4.2,activeRegion==='tower'?9:activeRegion==='forest'?24:4.7))}
  })

  const visitorColor = id => {
    let hash = 0
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0
    return new THREE.Color().setHSL((Math.abs(hash) % 360) / 360, 0.48, 0.57)
  }
  const labelSprite = text => {
    const labelCanvas = document.createElement('canvas')
    labelCanvas.width = 256
    labelCanvas.height = 64
    const context = labelCanvas.getContext('2d')
    context.fillStyle = 'rgba(10,10,9,.78)'
    context.fillRect(4, 8, 248, 48)
    context.fillStyle = '#f1dfb4'
    context.font = '24px Georgia'
    context.textAlign = 'center'
    context.fillText(String(text).slice(0, 18), 128, 40)
    const texture = new THREE.CanvasTexture(labelCanvas)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }))
    sprite.scale.set(2.1, 0.52, 1)
    sprite.position.y = 2.25
    return sprite
  }
  const interactionTargets = []
  const makeNpc = (id, name, service, x, z, colorHex) => {
    const group = new THREE.Group()
    group.userData = { id, name, service }
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.78, 3, 6), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88, flatShading: true }))
    body.position.y = 0.86
    body.castShadow = true
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshStandardMaterial({ color: '#c6ad8a', roughness: 1, flatShading: true }))
    head.position.y = 1.55
    body.userData = group.userData
    interactionTargets.push(body)
    group.add(body, head, labelSprite(name))
    group.position.set(x, 0, z)
    citadel.add(group)
    return group
  }
  makeNpc('merchant', 'Elian · Merchant', 'shop', -4.6, -1.2, '#9d7444')
  makeNpc('cartographer', 'Nera · Cartographer', 'quests', 4.3, -1.5, '#687a6c')
  makeNpc('wayfinder', 'Orro · Wayfinder', 'towerPortal', 0, -4.1, '#717286')
  makeNpc('quartermaster', 'Solenne · Quartermaster', 'dailyReward', -6, -1.8, '#856a8f')
  makeNpc('catkeeper', 'Mara · Cat Keeper', 'catQuest', 6, -1.8, '#b37b52')
  catGroup=new THREE.Group();catGroup.userData={id:'pip-cat',name:'Pip · Lost Cat',service:'catFound'};catGroup.visible=false
  const catBody=new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),new THREE.MeshStandardMaterial({color:'#d09d63',roughness:.85,flatShading:true}));catBody.scale.set(1.35,.8,.78);catBody.position.y=.38;catBody.userData=catGroup.userData;catBody.castShadow=true;catGroup.add(catBody)
  const catHead=new THREE.Mesh(new THREE.SphereGeometry(.25,8,8),new THREE.MeshStandardMaterial({color:'#d09d63',roughness:.85,flatShading:true}));catHead.position.set(0,.55,.35);catGroup.add(catHead)
  for(const side of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.1,.25,5),catHead.material);ear.position.set(side*.15,.78,.34);catGroup.add(ear);const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,6,6),new THREE.MeshBasicMaterial({color:'#f4d35e'}));eye.position.set(side*.09,.58,.57);catGroup.add(eye)}
  const tail=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.55,3,6),catHead.material);tail.position.set(0,.55,-.38);tail.rotation.x=-.8;catGroup.add(tail);catGroup.add(labelSprite('PIP · LOST CAT'));catGroup.position.set(-5.7,0,3.4);citadel.add(catGroup);interactionTargets.push(catBody)
  document.addEventListener('sol-cat-quest-started',()=>{if(!localStorage.getItem('sol-invictus-cat-returned'))catGroup.visible=true})
  document.addEventListener('sol-cat-returned',()=>{catGroup.visible=false;localStorage.setItem('sol-invictus-cat-returned','true')})
  const towerGround = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.5, 0.8, 16), new THREE.MeshStandardMaterial({ color: '#282921', roughness: 0.92, flatShading: true }))
  towerGround.position.y = -0.45; towerGround.receiveShadow = true; towerRealm.add(towerGround)
  const towerFloor = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.4, 0.18, 32), new THREE.MeshStandardMaterial({ color: '#4b493b', roughness: 0.85, flatShading: true }))
  towerFloor.position.y = 0.02; towerFloor.receiveShadow = true; towerRealm.add(towerFloor)
  if(activeRegion==='tower')activeGround=towerFloor
  const towerStone = new THREE.MeshStandardMaterial({ color: '#34362f', roughness: 0.95, flatShading: true })
  const towerGold = new THREE.MeshStandardMaterial({ color: '#b9954c', metalness: 0.45, roughness: 0.48, flatShading: true })
  const towerFlameMat = new THREE.MeshBasicMaterial({ color: '#e98042' })
  for (let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*10.6,z=Math.sin(a)*10.6;const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.42,.58,5.8,6),towerStone);pillar.position.set(x,2.8,z);pillar.castShadow=true;towerRealm.add(pillar);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.7,.6,.3,6),towerGold);cap.position.set(x,5.75,z);towerRealm.add(cap);if(i%2===0){const brazier=new THREE.Mesh(new THREE.IcosahedronGeometry(.26,1),towerFlameMat);brazier.position.set(x*.88,1.5,z*.88);towerRealm.add(brazier);const light=new THREE.PointLight('#e77c40',8,8,2);light.position.set(x*.88,2,z*.88);towerRealm.add(light)}}
  const towerRuntime=new THREE.Group(); towerRealm.add(towerRuntime)
  const towerTargets=[]
  let towerState={floor:1,foes:[],cleared:false,chestRequired:false,chestOpened:false}
  let towerChest=null,greenPlate=null,plateReady=false,advanceSent=false
  const makeTowerActor=(name,index,count)=>{
    const group=new THREE.Group()
    const wisp=/Wisp/.test(name),hound=/Hound/.test(name),stalker=/Stalker/.test(name),goblin=/Goblin/.test(name),warden=/Warden|Underchief/.test(name),boss=/Sun-Eater|War Chief/.test(name),elite=warden||boss
    const palette=wisp?['#80604e','#332820','#f3a85a']:hound?['#65534a','#302822','#d77a4d']:stalker?['#46544c','#202a25','#9cd0a3']:goblin?['#668447','#2b3827','#ffc46b']:['#70403a','#2a2020','#f3a85a']
    const skin=new THREE.MeshStandardMaterial({color:palette[0],roughness:.9,flatShading:true,emissive:wisp?'#a7431c':'#000000',emissiveIntensity:wisp?.32:0})
    const dark=new THREE.MeshStandardMaterial({color:palette[1],roughness:.96,flatShading:true})
    const glow=new THREE.MeshBasicMaterial({color:palette[2]})
    const add=(geometry,material,x,y,z,sx=1,sy=1,sz=1,rz=0)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.rotation.z=rz;mesh.castShadow=true;group.add(mesh);return mesh}
    if(wisp){
      add(new THREE.IcosahedronGeometry(elite?.62:.43,1),skin,0,1.25,0,1,.9,.85)
      add(new THREE.IcosahedronGeometry(.18,1),glow,0,1.25,.35,1.2,1.2,.7)
      for(const side of [-1,1])add(new THREE.ConeGeometry(.12,.7,5),dark,side*.2,.55,-.04,.8,1.3,.8,side*.18)
      const halo=add(new THREE.TorusGeometry(.58,.035,5,18),glow,0,.85,0);halo.rotation.x=Math.PI/2
    }else if(hound){
      const torso=add(new THREE.CapsuleGeometry(.29,.68,3,7),skin,0,.62,-.04,1,.82,1.45,Math.PI/2)
      add(new THREE.IcosahedronGeometry(.3,1),skin,0,.72,.63,1.1,.9,1.1)
      add(new THREE.ConeGeometry(.09,.2,5),glow,-.12,.78,.89,1,1,1,Math.PI/2)
      add(new THREE.ConeGeometry(.09,.2,5),glow,.12,.78,.89,1,1,1,Math.PI/2)
      for(const x of [-.22,.22])for(const z of [-.4,.42])add(new THREE.CapsuleGeometry(.09,.3,2,5),dark,x,.27,z,1,1,1,x*.6)
      torso.castShadow=true
    }else if(goblin){
      const stature=elite?1.08:.78
      add(new THREE.CapsuleGeometry(elite?.43:.32,elite?.58:.42,3,7),skin,0,stature,0,1,1,1)
      add(new THREE.IcosahedronGeometry(elite?.34:.27,1),skin,0,stature+.65,.04,1,1,.9)
      for(const side of [-1,1]){add(new THREE.ConeGeometry(.13,.42,5),skin,side*.33,stature+.72,0,.85,1,1,side*-.65);add(new THREE.SphereGeometry(.045,6,5),glow,side*.12,stature+.67,.25)}
      add(new THREE.BoxGeometry(.12,elite?1.5:1.05,.12),towerGold,.48,stature-.1,.12,1,1,1,-.28)
      const shield=add(new THREE.CylinderGeometry(elite?.4:.3,elite?.4:.3,.13,7),towerGold,-.43,stature-.08,.2,1,1,1);shield.rotation.x=Math.PI/2
      add(new THREE.BoxGeometry(.08,.55,.16),glow,-.43,stature-.08,.29)
    }else{
      const height=elite?1.25:1
      add(new THREE.CapsuleGeometry(elite?.54:.34,elite?.78:.65,3,7),skin,0,height,0,1,1,1)
      add(new THREE.IcosahedronGeometry(elite?.4:.3,1),skin,0,height+.9,.02,1,1,.95)
      for(const side of [-1,1]){
        add(new THREE.SphereGeometry(.05,6,5),glow,side*.14,height+.93,.27)
        if(elite){add(new THREE.ConeGeometry(.14,.65,5),towerGold,side*.31,height+1.3,0,1,1,1,side*.42);add(new THREE.BoxGeometry(.35,.24,.38),dark,side*.49,height+.36,0)}
      }
      add(new THREE.BoxGeometry(.13,elite?1.55:1.1,.16),towerGold,.55,height-.12,.16,1,1,1,-.32)
      if(stalker){add(new THREE.ConeGeometry(.22,.65,5),dark,0,height+.35,-.16,1,1,1,Math.PI);add(new THREE.CapsuleGeometry(.11,.55,2,5),dark,-.48,height-.12,.05,1,1,1,-.45);add(new THREE.CapsuleGeometry(.11,.55,2,5),dark,.48,height-.12,.05,1,1,1,.45)}
      if(elite){const crest=add(new THREE.TorusGeometry(.42,.055,5,12),glow,0,height+1.15,-.08);crest.rotation.x=Math.PI/2}
    }
    const lane=index===0?0:(index%2?Math.ceil(index/2):-Math.ceil(index/2))
    group.position.set(lane*3.4,0,-1.2-(Math.abs(lane)%2)*1.2)
    group.userData={name,index,phase:Math.random()*6,kind:wisp?'wisp':hound?'hound':stalker?'stalker':goblin?'goblin':elite?'elite':'ash',home:group.position.clone()}
    group.add(labelSprite(name));return {group,body:group}
  }
  let chestLid=null
  const combatEffects=[]
  let cameraKickUntil=0
  const clearTowerProps=()=>{towerRuntime.clear();towerTargets.length=0;towerChest=null;chestLid=null;greenPlate=null;plateReady=false;advanceSent=false}
  const makeExitPlate=()=>{if(greenPlate)return;greenPlate=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.65,.2,12),new THREE.MeshStandardMaterial({color:'#1f412f',metalness:.2,roughness:.6,emissive:'#0e4928',emissiveIntensity:.35}));base.position.y=.16;greenPlate.add(base);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.08,8,32),new THREE.MeshBasicMaterial({color:'#62f29a'}));ring.rotation.x=Math.PI/2;ring.position.y=.32;greenPlate.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.55,3.6,8,1,true),new THREE.MeshBasicMaterial({color:'#58db8c',transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=2;greenPlate.add(beam);greenPlate.position.set(0,0,-7);greenPlate.visible=false;towerRuntime.add(greenPlate);const glow=new THREE.PointLight('#43e681',0,8,2);glow.position.set(0,1,-7);greenPlate.add(glow);greenPlate.userData.glow=glow}
  const makeRewardChest=()=>{if(towerChest)return;towerChest=new THREE.Group();const wood=new THREE.MeshStandardMaterial({color:'#593b24',roughness:.8,flatShading:true});const box=new THREE.Mesh(new THREE.BoxGeometry(1.3,.72,.82),wood);box.position.y=.5;box.castShadow=true;chestLid=new THREE.Mesh(new THREE.BoxGeometry(1.34,.24,.86),towerGold);chestLid.position.y=.98;chestLid.castShadow=true;const lock=new THREE.Mesh(new THREE.BoxGeometry(.18,.27,.07),towerGold);lock.position.set(0,.66,.46);towerChest.add(box,chestLid,lock,labelSprite('SUNBOUND CACHE'));towerChest.position.set(0,0,-4);towerChest.userData={kind:'chest'};towerRuntime.add(towerChest);towerTargets.push(towerChest)}
  document.addEventListener('sol-world-floor-state',event=>{towerState={...towerState,...event.detail};clearTowerProps();towerState.foes=(towerState.foes||[]).filter(foe=>!foe.defeated);towerState.foes.forEach((foe,index)=>{const actor=makeTowerActor(foe.name,index,towerState.foes.length);actor.group.userData.foeIndex=foe.index;actor.group.userData.kind='enemy';actor.group.userData.activeFoe=index===0;actor.group.userData.bob=Math.random()*6;towerRuntime.add(actor.group);towerTargets.push(actor.group)});makeExitPlate();if(towerState.cleared){if(towerState.chestRequired&&!towerState.chestOpened)makeRewardChest();else{plateReady=true;greenPlate.visible=true}}})
  document.addEventListener('sol-world-enemy-defeated',event=>{const target=towerTargets.find(item=>item.userData.kind==='enemy'&&item.userData.foeIndex===event.detail?.index);if(target){towerRuntime.remove(target);towerTargets.splice(towerTargets.indexOf(target),1)}})
  document.addEventListener('sol-world-chest-opening',()=>{if(chestLid){chestLid.rotation.x=-.92;chestLid.position.z=-.28}})
  document.addEventListener('sol-world-chest-opened',()=>{if(towerChest){towerRuntime.remove(towerChest);const index=towerTargets.indexOf(towerChest);if(index>=0)towerTargets.splice(index,1);towerChest=null;chestLid=null}plateReady=true;if(greenPlate)greenPlate.visible=true})
  document.addEventListener('sol-world-player-attack',event=>{if(avatarWeaponRig)avatarWeaponRig.userData.swingUntil=performance.now()+310;const target=towerTargets.find(item=>item.userData.kind==='enemy'&&item.userData.activeFoe);if(!target)return;const slash=new THREE.Mesh(new THREE.TorusGeometry(.72,.055,5,18,Math.PI*1.3),new THREE.MeshBasicMaterial({color:event.detail?.ability==='Strike'?'#f0d18a':'#82d7bd',transparent:true,opacity:.95,depthWrite:false}));slash.position.copy(target.position);slash.position.y+=1.15;slash.rotation.set(.2,Math.PI/2,Math.PI/2);towerRuntime.add(slash);combatEffects.push({mesh:slash,age:0,life:.28});target.userData.hitUntil=performance.now()+180})
  document.addEventListener('sol-world-guard',()=>{if(avatarShieldRig)avatarShieldRig.userData.guardUntil=performance.now()+1200})
  document.addEventListener('sol-world-dodge',()=>{playerRig.userData.dodgeUntil=performance.now()+650})
  document.addEventListener('sol-world-enemy-telegraph',()=>{const target=towerTargets.find(item=>item.userData.kind==='enemy'&&item.userData.activeFoe);if(target){target.userData.telegraphUntil=performance.now()+700;const warning=new THREE.Mesh(new THREE.TorusGeometry(.66,.045,4,20),new THREE.MeshBasicMaterial({color:'#f27752',transparent:true,opacity:.9,depthWrite:false}));warning.rotation.x=Math.PI/2;warning.position.y=.08;target.add(warning);target.userData.warningRing=warning}})
  document.addEventListener('sol-world-enemy-hit',()=>{cameraKickUntil=performance.now()+190;const target=towerTargets.find(item=>item.userData.kind==='enemy'&&item.userData.activeFoe);if(target)target.userData.lungeUntil=performance.now()+300})
  document.addEventListener('sol-travel-region', event => {
    activeRegion = ['forest','tower'].includes(event.detail) ? event.detail : 'citadel'
    localStorage.setItem('sol-invictus-region', activeRegion)
    citadel.visible = activeRegion === 'citadel'
    moonveil.visible = activeRegion === 'forest'
    towerRealm.visible = activeRegion === 'tower'
    activeGround = activeRegion === 'forest' ? forestGround : activeRegion === 'tower' ? towerFloor : ground
    scene.background.set(activeRegion === 'forest' ? '#172018' : activeRegion==='tower'?'#14130f':'#090b0e')
    scene.fog.color.set(activeRegion === 'forest' ? '#202a21' : activeRegion==='tower'?'#211b17':'#11120f')
    scene.fog.density = activeRegion === 'forest' ? 0.026 : activeRegion==='tower'?0.022:0.035
    playerRig.position.set(0, 0, activeRegion==='tower'?4.5:2.3)
    moveTarget = null
    advanceSent=false
    document.dispatchEvent(new CustomEvent('sol-world-position', { detail: { x: Math.round(50+playerRig.position.x*5.4), y: Math.round(50+playerRig.position.z*7.5), scene: activeRegion } }))
  })
  document.addEventListener('sol-online-presence', event => {
    const people = event.detail.filter(person => ['citadel','forest','tower'].includes(person.scene) && person.id !== localStorage.getItem('sol-invictus-online-id')).slice(0, 60)
    const present = new Set(people.map(person => person.id))
    visitors.forEach((group, id) => { if (!present.has(id)) { group.parent?.remove(group); visitors.delete(id) } })
    people.forEach(person => {
      let group = visitors.get(person.id)
      if (!group) {
        group = new THREE.Group()
        const color = visitorColor(person.id)
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.82, 3, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true }))
        body.position.y = 0.85
        body.castShadow = true
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 7, 5), new THREE.MeshStandardMaterial({ color: '#c7aa84', roughness: 1, flatShading: true }))
        head.position.y = 1.55
        group.add(body, head, labelSprite(person.name))
        visitors.set(person.id, group)
      }
      const region=person.scene==='forest'?moonveil:person.scene==='tower'?towerRealm:citadel
      if(group.parent!==region){group.parent?.remove(group);region.add(group)}
      group.userData.scene=person.scene
      group.position.set((Number(person.x)-50)/5.4,0,(Number(person.y)-50)/7.5)
    })
  })
  let previousFrame = performance.now()
  let elapsed = 0
  const animate = () => {
    requestAnimationFrame(animate)
    const now = performance.now()
    const delta = Math.min((now - previousFrame) / 1000, 0.05)
    previousFrame = now
    playerAnimator.mixer?.update(delta)
    if(avatarWeaponRig?.userData.swingUntil){const left=Math.max(0,avatarWeaponRig.userData.swingUntil-now);avatarWeaponRig.rotation.z=-.16-Math.sin((1-left/310)*Math.PI)*.95;if(!left)avatarWeaponRig.userData.swingUntil=0}
    if(avatarShieldRig?.userData.guardUntil){const left=Math.max(0,avatarShieldRig.userData.guardUntil-now);avatarShieldRig.rotation.y=Math.sin((1-left/1200)*Math.PI)*-.35;if(!left)avatarShieldRig.userData.guardUntil=0}
    const dodgeLeft=Math.max(0,(playerRig.userData.dodgeUntil||0)-now);playerRig.rotation.z=dodgeLeft?Math.sin((1-dodgeLeft/650)*Math.PI)*.22:THREE.MathUtils.damp(playerRig.rotation.z,0,10,delta)
    elapsed += delta
    const time = elapsed
    flame.scale.set(0.9 + Math.sin(time * 5) * 0.12, 1 + Math.sin(time * 7) * 0.2, 0.9 + Math.cos(time * 4) * 0.12)
    fireLight.intensity = 19 + Math.sin(time * 8) * 2
    if(plateReady&&greenPlate){greenPlate.rotation.y+=delta*.35;greenPlate.userData.glow.intensity=4+Math.sin(time*3)*2;if(playerRig.position.distanceTo(greenPlate.position)<1.65&&!advanceSent){advanceSent=true;document.dispatchEvent(new CustomEvent('sol-world-floor-advance',{detail:{floor:towerState.floor}}))}}
    towerTargets.filter(target=>target.userData.kind==='enemy').forEach(target=>{const phase=target.userData.phase||0,home=target.userData.home||target.position;target.position.copy(home);const bob=target.userData.kind==='wisp'?.17:target.userData.kind==='hound'?.025:.07;target.position.y+=Math.sin(time*(target.userData.kind==='wisp'?2.8:1.7)+phase)*bob;const lungeLeft=Math.max(0,(target.userData.lungeUntil||0)-performance.now());if(lungeLeft)target.position.z+=Math.sin((1-lungeLeft/300)*Math.PI)*.58;if(target.userData.warningRing){const remaining=Math.max(0,(target.userData.telegraphUntil-performance.now())/700);target.userData.warningRing.scale.setScalar(1.15-remaining*.3);target.userData.warningRing.material.opacity=remaining*.9;if(remaining<=0){target.remove(target.userData.warningRing);target.userData.warningRing.geometry.dispose();target.userData.warningRing.material.dispose();target.userData.warningRing=null}}if(target.userData.hitUntil>performance.now())target.scale.setScalar(1.04);else target.scale.lerp(new THREE.Vector3(1,1,1),.22);if(target.userData.kind==='hound')target.rotation.y=Math.sin(time*1.3+phase)*.08;if(towerState.floor%10===0&&target.userData.name===towerState.boss)target.rotation.y=Math.sin(time*.45)*.2})
    combatEffects.forEach((effect,index)=>{effect.age+=delta;const progress=Math.min(1,effect.age/effect.life);effect.mesh.scale.setScalar(1+progress*.55);effect.mesh.material.opacity=1-progress;if(progress>=1){towerRuntime.remove(effect.mesh);effect.mesh.geometry.dispose();effect.mesh.material.dispose();combatEffects.splice(index,1)}})
    world.rotation.y = localStorage.getItem('sol-invictus-reduced-motion') === 'true' ? 0 : Math.sin(time * 0.09) * 0.01
    if (!document.body.classList.contains('menu-open') && !document.body.classList.contains('loot-open') && ['citadel','forest','tower'].includes(activeRegion)) {
      let dx = 0, dz = 0
      if (directions.has('KeyW') || directions.has('ArrowUp')) dz -= 1
      if (directions.has('KeyS') || directions.has('ArrowDown')) dz += 1
      if (directions.has('KeyA') || directions.has('ArrowLeft')) dx -= 1
      if (directions.has('KeyD') || directions.has('ArrowRight')) dx += 1
      if (moveTarget && !dx && !dz) {
        const distance = Math.hypot(moveTarget.x - playerRig.position.x, moveTarget.z - playerRig.position.z)
        if (distance < 0.12) moveTarget = null
        else { dx = (moveTarget.x - playerRig.position.x) / distance; dz = (moveTarget.z - playerRig.position.z) / distance }
      } else if (dx || dz) moveTarget = null
      const movingNow=Boolean(dx||dz),runningNow=movingNow&&(directions.has('ShiftLeft')||directions.has('ShiftRight'))
      if (movingNow) {
        const length = Math.hypot(dx, dz), speed = (activeRegion==='tower'?4.1:3.3) * (runningNow?1.55:1) * delta
        const bound=activeRegion==='tower'?9:activeRegion==='forest'?24:8.2
        playerRig.position.x = THREE.MathUtils.clamp(playerRig.position.x + dx / length * speed, -bound, bound)
        playerRig.position.z = THREE.MathUtils.clamp(playerRig.position.z + dz / length * speed, activeRegion==='tower'?-9:-4.2, activeRegion==='tower'?9:activeRegion==='forest'?24:4.7)
        playerRig.rotation.y = Math.atan2(dx, dz) + Math.PI
        document.dispatchEvent(new CustomEvent('sol-world-position', { detail: { x: Math.round(50 + playerRig.position.x * 5.4), y: Math.round(50 + playerRig.position.z * 7.5), scene: activeRegion } }))
      }
      playPlayerAnimation(movingNow?(runningNow?'Run':'Walk'):'Idle')
      const follow=1-Math.exp(-delta*4.2)
      camera.position.x += (playerRig.position.x - camera.position.x) * follow
      camera.position.z += ((activeRegion==='tower'?playerRig.position.z+13:activeRegion==='forest'?playerRig.position.z+13:12)-camera.position.z)*follow
      camera.position.y += ((activeRegion==='tower'?7:4.5)-camera.position.y)*follow
      const shaken=performance.now()<cameraKickUntil
      camera.lookAt(playerRig.position.x+(shaken?(Math.random()-.5)*.12:0),1.2+(shaken?(Math.random()-.5)*.1:0),playerRig.position.z-2.3)
    }
    renderer.render(scene, camera)
  }
  document.addEventListener('sol-graphics-quality', event => {
    renderer.setPixelRatio(event.detail === 'low' ? 1 : Math.min(devicePixelRatio || 1, 1.5))
    renderer.shadowMap.enabled = event.detail !== 'low'
    resize()
  })
  animate()
  document.dispatchEvent(new CustomEvent('sol-world-scene-ready'))
}
