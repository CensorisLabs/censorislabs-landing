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
  // A small ember flask that rises to the helm when the player drinks.
  const flaskProp=new THREE.Group()
  const flaskBody=new THREE.Mesh(new THREE.CylinderGeometry(.085,.105,.28,8),new THREE.MeshStandardMaterial({color:'#c9792f',emissive:'#9a4315',emissiveIntensity:.55,roughness:.38,metalness:.15,flatShading:true}));flaskBody.position.y=.13;flaskBody.castShadow=true;flaskProp.add(flaskBody)
  const flaskNeck=new THREE.Mesh(new THREE.CylinderGeometry(.038,.05,.1,7),new THREE.MeshStandardMaterial({color:'#d8b362',metalness:.55,roughness:.4,flatShading:true}));flaskNeck.position.y=.31;flaskProp.add(flaskNeck)
  const flaskGlow=new THREE.Mesh(new THREE.IcosahedronGeometry(.07,0),new THREE.MeshBasicMaterial({color:'#ffe3a0'}));flaskGlow.position.y=.37;flaskGlow.name='glow';flaskProp.add(flaskGlow)
  flaskProp.visible=false;flaskProp.position.set(.62,1.0,.02);flaskProp.rotation.z=-.25;flaskProp.scale.setScalar(1.35);playerRig.add(flaskProp)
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
  const isInputFocused = () => Boolean(document.activeElement && document.activeElement.matches && document.activeElement.matches('input,textarea,select,[contenteditable="true"]'))
  addEventListener('keydown', event => {
    const inputPaused=document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open')||isInputFocused()
    if (event.code === 'KeyF' && activeRegion==='tower' && !inputPaused) { tryPlayerAttack('Strike'); event.preventDefault(); return }
    if (event.code === 'KeyG' && activeRegion==='tower' && !inputPaused) { guardKeyHeld=true; if(!event.repeat)guardTapUntil=performance.now()+320; event.preventDefault(); return }
    if (event.code === 'Space' && activeRegion==='tower' && !inputPaused) { event.preventDefault(); if(!event.repeat)tryPlayerDodge(); return }
    if (event.code === 'KeyQ' && activeRegion==='tower' && !inputPaused) { event.preventDefault(); if(!event.repeat)document.dispatchEvent(new CustomEvent('sol-world-ability')); return }
    if (event.code === 'KeyR' && activeRegion==='tower' && !inputPaused) { event.preventDefault(); if(!event.repeat)tryPlayerFlask(); return }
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
    if (isInputFocused()) return
    directions.add(event.code)
    if (!document.body.classList.contains('menu-open')) event.preventDefault()
  })
  addEventListener('keyup', event => { if(event.code==='KeyG')guardKeyHeld=false; directions.delete(event.code) })
  addEventListener('blur', () => { directions.clear(); guardKeyHeld=false })
  addEventListener('pointerup', event => { if(event.button===2)guardKeyHeld=false })
  canvas.addEventListener('contextmenu', event => event.preventDefault())
  canvas.addEventListener('pointerdown', event => {
    if (event.target.closest('[data-service]')) return
    const inputPaused=document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open')||isInputFocused()
    if (activeRegion==='tower' && !inputPaused) {
      if (event.button===0) { event.preventDefault(); tryPlayerAttack('Strike'); return }
      if (event.button===2) { event.preventDefault(); guardKeyHeld=true; return }
      return
    }
    const bounds = canvas.getBoundingClientRect()
    const pointer = new THREE.Vector2((event.clientX - bounds.left) / bounds.width * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1)
    const ray = new THREE.Raycaster()
    ray.setFromCamera(pointer, camera)
    const worldHit=ray.intersectObjects(towerTargets,true)[0]
    if(worldHit){const target=worldHit.object.userData.kind==='enemy'?worldHit.object:worldHit.object.parent;if(target.userData.kind==='chest'){if(playerRig.position.distanceTo(target.position)<4)document.dispatchEvent(new CustomEvent('sol-world-chest-interact'));else moveTarget=target.position.clone().setY(0)}return}
    const characterHit = ray.intersectObjects(interactionTargets, false)[0]
    if (characterHit) {
      document.dispatchEvent(new CustomEvent('sol-npc-interact', { detail: characterHit.object.parent.userData }))
      return
    }
    const hit = ray.intersectObject(activeGround)[0]
    if (hit) {const bound=activeRegion==='forest'?24:8.2;moveTarget=new THREE.Vector3(THREE.MathUtils.clamp(hit.point.x,-bound,bound),0,THREE.MathUtils.clamp(hit.point.z,activeRegion==='forest'?-4.2:-4.2,activeRegion==='forest'?24:4.7))}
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
  const towerGround = new THREE.Mesh(new THREE.CylinderGeometry(17, 17.8, 0.8, 20), new THREE.MeshStandardMaterial({ color: '#282921', roughness: 0.92, flatShading: true }))
  towerGround.position.y = -0.45; towerGround.receiveShadow = true; towerRealm.add(towerGround)
  const towerFloor = new THREE.Mesh(new THREE.CylinderGeometry(15, 15.4, 0.18, 48), new THREE.MeshStandardMaterial({ color: '#4b493b', roughness: 0.85, flatShading: true }))
  towerFloor.position.y = 0.02; towerFloor.receiveShadow = true; towerRealm.add(towerFloor)
  if(activeRegion==='tower')activeGround=towerFloor
  const towerStone = new THREE.MeshStandardMaterial({ color: '#34362f', roughness: 0.95, flatShading: true })
  const towerGold = new THREE.MeshStandardMaterial({ color: '#b9954c', metalness: 0.45, roughness: 0.48, flatShading: true })
  const towerFlameMat = new THREE.MeshBasicMaterial({ color: '#e98042' })
  const towerPillars=new THREE.Group();towerRealm.add(towerPillars)
  for (let i=0;i<12;i++){const a=i*Math.PI/6;if(Math.sin(a)>-0.1)continue;const x=Math.cos(a)*14.4,z=Math.sin(a)*14.4;const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.5,.68,7.2,6),towerStone);pillar.position.set(x,3.5,z);pillar.castShadow=true;towerPillars.add(pillar);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.82,.7,.32,6),towerGold);cap.position.set(x,7.18,z);towerPillars.add(cap);if(i%2===0){const brazier=new THREE.Mesh(new THREE.IcosahedronGeometry(.3,1),towerFlameMat);brazier.position.set(x*.9,1.8,z*.9);towerPillars.add(brazier);const light=new THREE.PointLight('#e77c40',10,10,2);light.position.set(x*.9,2.4,z*.9);towerPillars.add(light)}}
  const towerRuntime=new THREE.Group(); towerRealm.add(towerRuntime)
  const towerTargets=[]
  const enemyLabelLayer=document.createElement('div');enemyLabelLayer.className='enemy-labels';enemyLabelLayer.style.display='none';document.body.append(enemyLabelLayer)
  const enemyLabelStyle=document.createElement('style')
  enemyLabelStyle.textContent='.enemy-labels{position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden}.enemy-label{position:absolute;width:138px;display:none;flex-direction:column;align-items:stretch;gap:3px;padding:4px 7px 5px;transform:translateX(-50%);background:rgba(10,10,9,.72);border:1px solid rgba(120,104,76,.45);border-radius:2px;text-align:center;color:#f1e3c3;font:11px/1.15 Georgia,serif;box-shadow:0 2px 6px rgba(0,0,0,.35);text-shadow:0 1px 2px #000}.enemy-label b{display:block;font-weight:400;font-size:11px;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.enemy-label i{display:block;height:6px;background:#2a211d;border:1px solid #5e5040;overflow:hidden}.enemy-label i span{display:block;height:100%;width:100%;background:linear-gradient(90deg,#8f2b23,#c95041);transition:width .16s ease}.enemy-label.boss{width:172px;border-color:rgba(201,168,106,.65)}.enemy-label.boss b{color:#f6d992;font-size:12px}.enemy-label.elite b{color:#efd7a6}@media(max-width:760px){.enemy-label{width:116px;padding:3px 5px 4px;font-size:10px}.enemy-label b{font-size:10px}.enemy-label.boss{width:146px}}'
  document.head.append(enemyLabelStyle)
  const enemyLabels=new Map()
  let roomRadius=15, roomBoss=false, roomElite=false
  const targetRing=new THREE.Mesh(new THREE.RingGeometry(.54,.62,28),new THREE.MeshBasicMaterial({color:'#e7c987',transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}))
  targetRing.rotation.x=-Math.PI/2;targetRing.position.y=.07;targetRing.visible=false;towerRealm.add(targetRing)
  let towerState={floor:1,foes:[],cleared:false,chestRequired:false,chestOpened:false}
  let towerChest=null,greenPlate=null,plateReady=false,advanceSent=false
  const makeEnemyLabel = (name, hp, max) => {
    const el=document.createElement('div');el.className='enemy-label'
    const title=document.createElement('b');title.textContent=String(name).slice(0,22)
    const track=document.createElement('i');const fill=document.createElement('span');track.append(fill);el.append(title,track)
    const drawBar=(currentHp,maximum)=>{fill.style.width=(Math.max(0,Math.min(1,currentHp/Math.max(1,maximum)))*100).toFixed(1)+'%'}
    drawBar(hp,max)
    return {el,userData:{drawBar}}
  }
  const makeTowerActor=(name,index,count)=> {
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
    group.position.set(lane*(roomBoss?4.2:3.9),0,-roomRadius*(roomBoss?.12:.17)-(Math.abs(lane)%2)*roomRadius*(roomBoss?.07:.1))
    const baseKind=wisp?'wisp':hound?'hound':stalker?'stalker':goblin?'goblin':elite?'elite':'ash'
    const sizeScale=boss?1.85:warden?1.35:1
    const speed=wisp?2.15:hound?3.1:stalker?2.9:boss?2.2:warden?2.35:2.45
    const reach=boss?4.5:warden?3.45:hound?2.35:2.35
    const hitRadius=boss?1.15:warden?.68:.38
    const label=makeEnemyLabel(name,1,1)
    group.scale.setScalar(sizeScale)
    if(boss)label.el.classList.add('boss');else if(elite)label.el.classList.add('elite')
    enemyLabels.set(group,label);enemyLabelLayer.append(label.el)
    group.userData={name,index,phase:Math.random()*6,kind:'enemy',baseKind,boss:boss,elite:elite,sizeScale,hitRadius,home:group.position.clone(),label,hp:1,maxHp:1,state:'chase',speed,reach,range:boss?3.5:hound?2.05:warden?2.65:2.1,windupBase:boss?840:warden?680:560,recover:boss?950:warden?780:650,cooldownBase:boss?1100:warden?1400:1150,nextAttackAt:performance.now()+900+index*380,staggerUntil:0,lungeUntil:0,hitUntil:0,warningRing:null,alive:true}
    return {group,body:group}
  }
  let chestLid=null
  const combatEffects=[]
  let cameraKickUntil=0
  const removeEnemyLabel=target=>{const label=enemyLabels.get(target);if(label){label.el.remove();enemyLabels.delete(target)}}
  const clearEnemyLabels=()=>{for(const label of enemyLabels.values())label.el.remove();enemyLabels.clear()}
  const clearTowerProps=()=>{clearEnemyLabels();towerRuntime.clear();towerTargets.length=0;towerChest=null;chestLid=null;greenPlate=null;plateReady=false;advanceSent=false}
  const makeExitPlate=()=>{if(greenPlate)return;greenPlate=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.65,.2,12),new THREE.MeshStandardMaterial({color:'#1f412f',metalness:.2,roughness:.6,emissive:'#0e4928',emissiveIntensity:.35}));base.position.y=.16;greenPlate.add(base);const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.08,8,32),new THREE.MeshBasicMaterial({color:'#62f29a'}));ring.rotation.x=Math.PI/2;ring.position.y=.32;greenPlate.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.55,3.6,8,1,true),new THREE.MeshBasicMaterial({color:'#58db8c',transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=2;greenPlate.add(beam);greenPlate.position.set(0,0,-roomRadius*.78);greenPlate.visible=false;towerRuntime.add(greenPlate);const glow=new THREE.PointLight('#43e681',0,10,2);glow.position.set(0,1,-roomRadius*.78);greenPlate.add(glow);greenPlate.userData.glow=glow}
  const makeRewardChest=()=>{if(towerChest)return;towerChest=new THREE.Group();const wood=new THREE.MeshStandardMaterial({color:'#593b24',roughness:.8,flatShading:true});const box=new THREE.Mesh(new THREE.BoxGeometry(1.3,.72,.82),wood);box.position.y=.5;box.castShadow=true;chestLid=new THREE.Mesh(new THREE.BoxGeometry(1.34,.24,.86),towerGold);chestLid.position.y=.98;chestLid.castShadow=true;const lock=new THREE.Mesh(new THREE.BoxGeometry(.18,.27,.07),towerGold);lock.position.set(0,.66,.46);towerChest.add(box,chestLid,lock,labelSprite('SUNBOUND CACHE'));towerChest.position.set(0,0,-roomRadius*.52);towerChest.userData={kind:'chest'};towerRuntime.add(towerChest);towerTargets.push(towerChest)}
  const clearEnemyWarning=target=>{const ring=target.userData.warningRing;if(ring){target.remove(ring);ring.geometry.dispose();ring.material.dispose();target.userData.warningRing=null}}
  const attachEnemyWarning=(target,duration)=>{
    clearEnemyWarning(target)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.78,.05,4,22),new THREE.MeshBasicMaterial({color:'#f27752',transparent:true,opacity:.9,depthWrite:false}))
    ring.rotation.x=Math.PI/2;ring.position.y=.1;target.add(ring)
    target.userData.warningRing=ring;target.userData.warningUntil=performance.now()+duration
  }
  document.addEventListener('sol-world-floor-state',event=>{
    towerState={...towerState,...event.detail}
    const floor=Number(towerState.floor)||1
    roomBoss=floor%10===0
    roomElite=Boolean(towerState.boss)&&!roomBoss
    roomRadius=roomBoss?20:roomElite?17:15
    const ratio=roomRadius/15
    towerGround.scale.set(ratio,1,ratio);towerFloor.scale.set(ratio,1,ratio);towerPillars.visible=!roomBoss
    scene.fog.density=roomBoss?0.010:roomElite?0.012:0.015
    clearTowerProps()
    const foes=(towerState.foes||[]).filter(foe=>!foe.defeated)
    foes.forEach((foe,slot)=>{
      const foeIndex=foe.index??slot
      const actor=makeTowerActor(foe.name,foeIndex,foes.length)
      const ud=actor.group.userData
      ud.foeIndex=foeIndex;ud.hp=Number(foe.hp??foe.maxHp??1);ud.maxHp=Number(foe.maxHp??ud.hp);ud.label?.userData?.drawBar?.(ud.hp,ud.maxHp)
      towerRuntime.add(actor.group);towerTargets.push(actor.group)
    })
    targetRing.visible=false
    if(activeRegion==='tower'){
      const spawnZ=roomRadius*.46
      playerRig.position.set(0,0,spawnZ);playerRig.rotation.y=0;playerRig.userData.turnTarget=0;moveTarget=null
      playerCombat.swing=null;playerCombat.guardActive=false;guardKeyHeld=false;guardTapUntil=0;playerCombat.dodgeUntil=0;playerCombat.dodgeInvulnUntil=0;playerCombat.counterUntil=0;playerCombat.counterReadyUntil=0;playerCombat.drinkStartAt=0;playerCombat.drinkUntil=0;playerCombat.drinkHealAt=0;playerCombat.drinkHealed=false;flaskProp.visible=false
      camera.position.set(0,roomBoss?10.5:8.2,spawnZ+roomRadius*.95)
    }
    makeExitPlate()
    if(towerState.cleared){if(towerState.chestRequired&&!towerState.chestOpened)makeRewardChest();else{plateReady=true;greenPlate.visible=true}}
  })
  document.addEventListener('sol-world-enemy-defeated',event=>{
    const index=Number(event.detail?.index)
    const target=towerTargets.find(item=>item.userData.kind==='enemy'&&item.userData.foeIndex===index)
    if(target){removeEnemyLabel(target);clearEnemyWarning(target);towerRuntime.remove(target);const at=towerTargets.indexOf(target);if(at>=0)towerTargets.splice(at,1)}
  })
  document.addEventListener('sol-world-foe-damaged',event=>{
    const index=Number(event.detail?.index)
    const target=towerTargets.find(item=>item.userData.kind==='enemy'&&item.userData.foeIndex===index)
    if(!target)return
    target.userData.hp=Number(event.detail?.hp??target.userData.hp);target.userData.maxHp=Number(event.detail?.max??target.userData.maxHp);target.userData.hitUntil=performance.now()+180;target.userData.label?.userData?.drawBar?.(target.userData.hp,target.userData.maxHp)
  })
  document.addEventListener('sol-world-chest-opening',()=>{if(chestLid){chestLid.rotation.x=-.92;chestLid.position.z=-.28}})
  document.addEventListener('sol-world-chest-opened',()=>{if(towerChest){towerRuntime.remove(towerChest);const index=towerTargets.indexOf(towerChest);if(index>=0)towerTargets.splice(index,1);towerChest=null;chestLid=null}plateReady=true;if(greenPlate)greenPlate.visible=true})
  document.addEventListener('sol-world-enemy-hit',event=>{if(Number(event.detail?.damage)>0)cameraKickUntil=performance.now()+190})
  document.addEventListener('sol-travel-region', event => {
    activeRegion = ['forest','tower'].includes(event.detail) ? event.detail : 'citadel'
    localStorage.setItem('sol-invictus-region', activeRegion)
    citadel.visible = activeRegion === 'citadel'
    moonveil.visible = activeRegion === 'forest'
    towerRealm.visible = activeRegion === 'tower'
    activeGround = activeRegion === 'forest' ? forestGround : activeRegion === 'tower' ? towerFloor : ground
    scene.background.set(activeRegion === 'forest' ? '#172018' : activeRegion==='tower'?'#14130f':'#090b0e')
    scene.fog.color.set(activeRegion === 'forest' ? '#202a21' : activeRegion==='tower'?'#211b17':'#11120f')
    scene.fog.density = activeRegion === 'forest' ? 0.026 : activeRegion==='tower'?(roomBoss?0.010:roomElite?0.012:0.015):0.035
    playerRig.position.set(0, 0, activeRegion==='tower'?roomRadius*.46:2.3)
    playerRig.userData.turnTarget = activeRegion==='tower'?0:playerRig.rotation.y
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
  let guardKeyHeld=false, guardTapUntil=0
  const combatState={health:100,stamina:100,flaskCharges:3,flaskMax:3}
  const playerCombat={swing:null,comboStep:0,comboResetAt:0,guardActive:false,guardStartAt:0,dodgeDir:new THREE.Vector3(0,0,1),dodgeUntil:0,dodgeInvulnUntil:0,nextDodgeAt:0,nextAttackAt:0,counterUntil:0,counterReadyUntil:0,drinkStartAt:0,drinkUntil:0,drinkHealAt:0,drinkHealed:false}
  document.addEventListener('sol-world-combat-state',event=>{if(event.detail){combatState.health=Number(event.detail.health??combatState.health);combatState.stamina=Number(event.detail.stamina??combatState.stamina);if(event.detail.flaskCharges!==undefined)combatState.flaskCharges=Number(event.detail.flaskCharges);if(event.detail.flaskMax!==undefined)combatState.flaskMax=Number(event.detail.flaskMax)}})
  const towerEnemies=()=>towerTargets.filter(target=>target.userData.kind==='enemy'&&!target.userData.dead)
  const nearestEnemy=(maxDistance=Infinity)=>{let best=null,bestDistance=maxDistance;for(const enemy of towerEnemies()){const distance=enemy.position.distanceTo(playerRig.position);if(distance<bestDistance){bestDistance=distance;best=enemy}}return best}
  const playerFacing=()=>new THREE.Vector3(-Math.sin(playerRig.rotation.y),0,-Math.cos(playerRig.rotation.y))
  const faceEnemy=target=>{if(!target)return;const dx=target.position.x-playerRig.position.x,dz=target.position.z-playerRig.position.z;if(Math.hypot(dx,dz)>0.01){const angle=Math.atan2(dx,dz)+Math.PI;playerRig.rotation.y=angle;playerRig.userData.turnTarget=angle}}
  const clampTowerPosition=radius=>{const max=Math.max(2,roomRadius-radius);const r=Math.hypot(playerRig.position.x,playerRig.position.z);if(r>max){playerRig.position.x*=max/r;playerRig.position.z*=max/r}}
  const addCombatEffect=(mesh,life)=>{towerRuntime.add(mesh);combatEffects.push({mesh,age:0,life})}
  const spawnSlash=(color,range)=>{
    const facing=playerFacing()
    const slash=new THREE.Mesh(new THREE.TorusGeometry(Math.min(1.15,range*.34),.055,5,18,Math.PI*1.35),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false}))
    slash.position.set(playerRig.position.x+facing.x*range*.36,1.12,playerRig.position.z+facing.z*range*.36)
    slash.rotation.set(Math.PI/2,0,-playerRig.rotation.y)
    addCombatEffect(slash,.28)
  }
  const spawnHitSpark=(position,color='#ffd889')=>{
    const spark=new THREE.Mesh(new THREE.TorusGeometry(.34,.035,4,14),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,depthWrite:false}))
    spark.position.copy(position);spark.position.y=1.15;spark.rotation.x=Math.PI/2;addCombatEffect(spark,.24)
  }
  const ATTACKS={
    Strike:{cost:10,cooldown:350,total:320,range:3.1,arc:Math.PI*.8,strikes:[70],color:'#f0d18a'},
    'Dawn Cleave':{cost:30,cooldown:700,total:540,range:3.9,arc:Math.PI*1.15,strikes:[155],color:'#f6b85e'},
    'Spear Dance':{cost:28,cooldown:650,total:560,range:3.4,arc:Math.PI*.65,strikes:[65,185,305],color:'#82d7bd'}
  }
  function performPlayerHit(swing){
    const now=performance.now(),def=ATTACKS[swing.ability]||ATTACKS.Strike,facing=playerFacing(),cosHalf=Math.cos(def.arc/2)
    for(const target of [...towerEnemies()]){
      const dx=target.position.x-playerRig.position.x,dz=target.position.z-playerRig.position.z,distance=Math.hypot(dx,dz)
      if(distance>def.range+(target.userData.hitRadius||.4))continue
      if(distance>1.2){const dot=(dx*facing.x+dz*facing.z)/distance;if(dot<cosHalf)continue}
      const counter=playerCombat.counterReadyUntil>now
      document.dispatchEvent(new CustomEvent('sol-world-player-hit',{detail:{index:target.userData.foeIndex,ability:swing.ability,combo:swing.comboStep,counter}}))
      if(counter)playerCombat.counterReadyUntil=0
      target.userData.hitUntil=now+180
      spawnHitSpark(target.position,def.color)
    }
  }
  function updatePlayerSwing(now){
    if(!playerCombat.swing)return
    const swing=playerCombat.swing
    for(const strike of swing.strikes){if(!strike.done&&now>=swing.startAt+strike.at){strike.done=true;performPlayerHit(swing)}}
    if(now>=swing.endsAt)playerCombat.swing=null
  }
  function tryPlayerAttack(ability='Strike', force=false){
    if(activeRegion!=='tower'||document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open'))return
    const now=performance.now(),def=ATTACKS[ability]||ATTACKS.Strike
    if(now<playerCombat.drinkUntil)return
    if(playerCombat.swing&&now<playerCombat.swing.endsAt)return
    if(!force&&now<playerCombat.nextAttackAt)return
    if(combatState.stamina<def.cost)return
    combatState.stamina=Math.max(0,combatState.stamina-def.cost)
    let comboStep=1
    if(ability==='Strike'){if(now<playerCombat.comboResetAt)comboStep=Math.min(3,playerCombat.comboStep+1);playerCombat.comboStep=comboStep;playerCombat.comboResetAt=now+1100}
    const target=nearestEnemy(def.range+2.8);if(target)faceEnemy(target)
    playerCombat.swing={ability,comboStep,startAt:now,endsAt:now+def.total,strikes:def.strikes.map(at=>({at,done:false}))}
    playerCombat.nextAttackAt=now+def.cooldown
    if(avatarWeaponRig)avatarWeaponRig.userData.swingUntil=now+(ability==='Strike'?310:480)
    spawnSlash(def.color,def.range)
    document.dispatchEvent(new CustomEvent('sol-world-attack',{detail:{ability,combo:comboStep}}))
  }
  function tryPlayerFlask(){
    if(activeRegion!=='tower'||document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open'))return
    const now=performance.now()
    if(now<playerCombat.drinkUntil)return
    if(playerCombat.swing||now<playerCombat.dodgeUntil){document.dispatchEvent(new CustomEvent('sol-world-flask-empty',{detail:{reason:'busy'}}));return}
    if((combatState.flaskCharges||0)<=0){document.dispatchEvent(new CustomEvent('sol-world-flask-empty',{detail:{reason:'empty'}}));return}
    if(combatState.health>=100){document.dispatchEvent(new CustomEvent('sol-world-flask-empty',{detail:{reason:'full'}}));return}
    playerCombat.drinkStartAt=now;playerCombat.drinkUntil=now+700;playerCombat.drinkHealAt=now+430;playerCombat.drinkHealed=false
    playerCombat.guardActive=false;guardKeyHeld=false;guardTapUntil=0
    if(flaskProp){flaskProp.visible=true;flaskProp.position.set(.62,1.0,.02);flaskProp.rotation.set(0,0,-.25);flaskProp.scale.setScalar(1.35)}
    document.dispatchEvent(new CustomEvent('sol-world-flask-start',{detail:{charges:combatState.flaskCharges}}))
  }
  function updateGuardState(){
    const now=performance.now()
    const active=activeRegion==='tower'&&!document.body.classList.contains('menu-open')&&!document.body.classList.contains('loot-open')&&now>=playerCombat.drinkUntil&&(guardKeyHeld||now<guardTapUntil)&&combatState.health>0
    if(active&&!playerCombat.guardActive){
      if(combatState.stamina<8){guardKeyHeld=false;guardTapUntil=0;playerCombat.guardActive=false;return}
      combatState.stamina=Math.max(0,combatState.stamina-8)
      playerCombat.guardActive=true;playerCombat.guardStartAt=now
      document.dispatchEvent(new CustomEvent('sol-world-guard'))
    } else if(!active&&playerCombat.guardActive){playerCombat.guardActive=false}
  }
  function tryPlayerDodge(){
    if(activeRegion!=='tower'||document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open'))return
    const now=performance.now();if(now<playerCombat.nextDodgeAt||playerCombat.swing||now<playerCombat.drinkUntil)return
    if(combatState.stamina<22)return
    combatState.stamina=Math.max(0,combatState.stamina-22)
    let dx=0,dz=0
    if(directions.has('KeyW')||directions.has('ArrowUp'))dz-=1
    if(directions.has('KeyS')||directions.has('ArrowDown'))dz+=1
    if(directions.has('KeyA')||directions.has('ArrowLeft'))dx-=1
    if(directions.has('KeyD')||directions.has('ArrowRight'))dx+=1
    if(!dx&&!dz){const target=nearestEnemy(7);if(target){const away=target.position.clone().sub(playerRig.position);away.y=0;if(away.length()>0.01)away.normalize();dx=-away.x;dz=-away.z}else dz=1}
    const length=Math.max(.001,Math.hypot(dx,dz));playerCombat.dodgeDir.set(dx/length,0,dz/length)
    playerCombat.dodgeUntil=now+370;playerCombat.dodgeInvulnUntil=now+340;playerCombat.nextDodgeAt=now+560
    playerRig.userData.dodgeUntil=now+680;playerRig.userData.turnTarget=Math.atan2(playerCombat.dodgeDir.x,playerCombat.dodgeDir.z)+Math.PI
    document.dispatchEvent(new CustomEvent('sol-world-dodge'))
  }
  function updateEnemies(now,delta,time){
    const paused=document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open')
    for(const target of [...towerEnemies()]){
      const ud=target.userData,phase=ud.phase||0,baseScale=ud.sizeScale||1
      let dx=playerRig.position.x-target.position.x,dz=playerRig.position.z-target.position.z,distance=Math.hypot(dx,dz)
      if(distance<.001){distance=.001;dx=.001}
      const targetRot=Math.atan2(dx,dz)
      target.rotation.y+=Math.atan2(Math.sin(targetRot-target.rotation.y),Math.cos(targetRot-target.rotation.y))*Math.min(1,delta*7)
      if(ud.hitUntil>now)target.scale.setScalar(baseScale*1.06);else target.scale.lerp(new THREE.Vector3(baseScale,baseScale,baseScale),.22)
      if(ud.warningRing){const remaining=Math.max(0,ud.warningUntil-now),ratio=remaining/Math.max(1,ud.windup||600);ud.warningRing.scale.setScalar(1.2-ratio*.35);ud.warningRing.material.opacity=Math.max(.12,ratio)*.9;if(remaining<=0)clearEnemyWarning(target)}
      if(paused)continue
      if(ud.staggerUntil>now){if(ud.warningRing)clearEnemyWarning(target);target.position.y=.03*Math.sin(time*9+phase);continue}
      if(ud.state==='windup'){
        if(now>=ud.strikeAt){
          ud.state='recover';ud.recoverUntil=now+ud.recover
          const toEnemyX=target.position.x-playerRig.position.x,toEnemyZ=target.position.z-playerRig.position.z,face=playerFacing()
          const facingGuard=distance>.001&&((toEnemyX*face.x+toEnemyZ*face.z)/distance)>.05
          const guarding=playerCombat.guardActive&&combatState.stamina>0&&facingGuard
          const dodged=now<playerCombat.dodgeInvulnUntil
          const perfect=guarding&&(playerCombat.counterUntil>now||(now-playerCombat.guardStartAt<300))
          if(distance<=ud.reach+.55&&combatState.health>0){
            document.dispatchEvent(new CustomEvent('sol-world-enemy-strike',{detail:{floor:towerState.floor,index:ud.foeIndex,enemy:ud.name,guarded:guarding,dodged,perfectGuard:perfect,boss:ud.boss}}))
            if(perfect){ud.staggerUntil=now+1100;ud.state='stagger';playerCombat.counterReadyUntil=now+2000;spawnHitSpark(playerRig.position,'#f6d27a');document.dispatchEvent(new CustomEvent('sol-world-guard-perfect',{detail:{index:ud.foeIndex,enemy:ud.name}}))}
          } else document.dispatchEvent(new CustomEvent('sol-world-enemy-miss',{detail:{index:ud.foeIndex,enemy:ud.name}}))
        }
        continue
      }
      if(ud.state==='stagger'){if(now>=ud.staggerUntil){ud.state='chase';ud.nextAttackAt=now+600}continue}
      if(ud.state==='recover'){if(now>=ud.recoverUntil){ud.state='chase';ud.nextAttackAt=Math.max(ud.nextAttackAt,now+300)}continue}
      const preferred=ud.range||2
      if(distance>preferred+.25){const step=Math.min(distance-preferred,ud.speed*delta);target.position.x+=dx/distance*step;target.position.z+=dz/distance*step}
      else if(distance<preferred-.45){const step=Math.min(preferred-distance,ud.speed*.65*delta);target.position.x-=dx/distance*step;target.position.z-=dz/distance*step}
      else{const orbit=(ud.foeIndex%2?1:-1)*ud.speed*.34*delta;target.position.x+=(-dz/distance)*orbit;target.position.z+=(dx/distance)*orbit}
      const maxRadius=Math.max(4,roomRadius-(ud.boss?3.4:ud.elite?2.6:2.0)),radius=Math.hypot(target.position.x,target.position.z)
      if(radius>maxRadius){target.position.x*=maxRadius/radius;target.position.z*=maxRadius/radius}
      const bob=ud.baseKind==='wisp'?.17:ud.baseKind==='hound'?.025:.07
      target.position.y=Math.sin(time*(ud.baseKind==='wisp'?2.8:1.7)+phase)*bob
      if(ud.state==='chase'&&now>=ud.nextAttackAt&&distance<=ud.reach+.8&&combatState.health>0){
        ud.state='windup';ud.windup=ud.windupBase;ud.strikeAt=now+ud.windup;ud.nextAttackAt=now+ud.windup+ud.recover+ud.cooldownBase
        attachEnemyWarning(target,ud.windup)
        document.dispatchEvent(new CustomEvent('sol-world-enemy-telegraph',{detail:{floor:towerState.floor,name:ud.name,index:ud.foeIndex}}))
      }
    }
    const focus=nearestEnemy()
    if(focus&&activeRegion==='tower'){
      targetRing.visible=true;targetRing.position.set(focus.position.x,.08,focus.position.z)
      targetRing.scale.setScalar((focus.userData.sizeScale||1)*(1+Math.sin(time*4)*.06))
    } else targetRing.visible=false
  }
  document.addEventListener('sol-world-ability-cast',event=>{
    const ability=event.detail?.ability
    if(ability==='Sunstep'){
      if(activeRegion!=='tower'||document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open'))return
      let dx=0,dz=0
      if(directions.has('KeyW')||directions.has('ArrowUp'))dz-=1
      if(directions.has('KeyS')||directions.has('ArrowDown'))dz+=1
      if(directions.has('KeyA')||directions.has('ArrowLeft'))dx-=1
      if(directions.has('KeyD')||directions.has('ArrowRight'))dx+=1
      if(!dx&&!dz){const target=nearestEnemy(8);if(target){const away=target.position.clone().sub(playerRig.position);away.y=0;if(away.length()>0.01)away.normalize();dx=-away.x;dz=-away.z}else dz=1}
      const length=Math.max(.001,Math.hypot(dx,dz)),now=performance.now()
      playerCombat.dodgeDir.set(dx/length,0,dz/length);playerCombat.dodgeUntil=now+560;playerCombat.dodgeInvulnUntil=now+900;playerRig.userData.dodgeUntil=now+680;playerRig.userData.turnTarget=Math.atan2(playerCombat.dodgeDir.x,playerCombat.dodgeDir.z)+Math.PI
    } else if(ability==='Guard Counter'){
      guardTapUntil=performance.now()+900;playerCombat.counterUntil=performance.now()+1500
    } else if(ability==='Dawn Cleave'||ability==='Spear Dance'){
      tryPlayerAttack(ability,true)
    }
  })
  document.addEventListener('sol-world-attack-request',()=>tryPlayerAttack('Strike'))
  document.addEventListener('sol-world-guard-request',()=>{guardTapUntil=performance.now()+850})
  document.addEventListener('sol-world-dodge-request',()=>tryPlayerDodge())
  document.addEventListener('sol-world-flask-request',()=>tryPlayerFlask())

  function updateEnemyLabels(){
    if(activeRegion!=='tower'||document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open')){
      if(enemyLabelLayer.style.display!=='none')enemyLabelLayer.style.display='none'
      return
    }
    enemyLabelLayer.style.display='block'
    const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight
    const items=[],projected=new THREE.Vector3()
    for(const target of towerEnemies()){
      const label=enemyLabels.get(target);if(!label)continue
      const ud=target.userData,anchorY=ud.boss?4.5:ud.elite?3.55:2.5
      projected.set(target.position.x,target.position.y+anchorY,target.position.z).project(camera)
      if(projected.z<-1||projected.z>1||Math.abs(projected.x)>1.25||Math.abs(projected.y)>1.4){label.el.style.display='none';continue}
      const sx=(projected.x*.5+.5)*width,sy=(-projected.y*.5+.5)*height
      const boxW=label.el.offsetWidth||(width<760?(ud.boss?146:116):(ud.boss?172:138))
      items.push({label,sx,desiredTop:sy-42,boxW,boxH:32})
    }
    items.sort((a,b)=>a.desiredTop-b.desiredTop||a.sx-b.sx)
    const placed=[]
    for(const item of items){
      let top=Math.max(6,item.desiredTop)
      for(const p of placed){
        if(Math.abs(item.sx-p.sx)<(item.boxW+p.boxW)/2+4&&top<p.top+p.boxH+4&&top+item.boxH+4>p.top)top=p.top+p.boxH+4
      }
      top=Math.min(height-item.boxH-6,Math.max(6,top))
      placed.push({sx:item.sx,top,boxW:item.boxW,boxH:item.boxH})
      item.label.el.style.display='flex'
      item.label.el.style.left=item.sx.toFixed(1)+'px'
      item.label.el.style.top=top.toFixed(1)+'px'
      item.label.el.style.zIndex=String(10+placed.length)
    }
  }
  let previousFrame = performance.now()
  let elapsed = 0
  const animate = () => {
    requestAnimationFrame(animate)
    const now = performance.now()
    const delta = Math.min((now - previousFrame) / 1000, 0.05)
    previousFrame = now
    playerAnimator.mixer?.update(delta)
    if(avatarWeaponRig?.userData.swingUntil){const left=Math.max(0,avatarWeaponRig.userData.swingUntil-now);avatarWeaponRig.rotation.z=-.16-Math.sin((1-left/310)*Math.PI)*.95;if(!left)avatarWeaponRig.userData.swingUntil=0}
    if(avatarShieldRig)avatarShieldRig.rotation.y=THREE.MathUtils.damp(avatarShieldRig.rotation.y,playerCombat.guardActive?-.42:0,14,delta)
    const dodgeLeft=Math.max(0,(playerRig.userData.dodgeUntil||0)-now);playerRig.rotation.z=dodgeLeft?Math.sin((1-dodgeLeft/680)*Math.PI)*.22:THREE.MathUtils.damp(playerRig.rotation.z,0,10,delta)
    const drinkProgress=playerCombat.drinkUntil>now?Math.min(1,Math.max(0,(now-playerCombat.drinkStartAt)/Math.max(1,playerCombat.drinkUntil-playerCombat.drinkStartAt))):-1
    if(flaskProp){
      if(drinkProgress>=0){
        const lift=Math.min(1,drinkProgress/.55),tilt=drinkProgress<.55?Math.sin((drinkProgress/.55)*Math.PI/2)*-1.02:-1.02+Math.max(0,(drinkProgress-.8)/.2)*.85
        flaskProp.visible=true
        flaskProp.position.set(.62-.2*lift,1.0+.8*lift,.02-.04*lift)
        flaskProp.rotation.set(tilt,0,-.25+.2*lift)
        flaskProp.scale.setScalar(1.35+Math.sin(drinkProgress*Math.PI)*.1)
        const flaskCore=flaskProp.getObjectByName('glow');if(flaskCore)flaskCore.scale.setScalar(.85+Math.sin(now*.022)*.22)
      } else flaskProp.visible=false
    }
    if(playerCombat.drinkUntil&&!playerCombat.drinkHealed&&now>=playerCombat.drinkHealAt){
      playerCombat.drinkHealed=true
      combatState.health=Math.min(100,combatState.health+45)
      spawnHitSpark(playerRig.position,'#b6e37f')
      document.dispatchEvent(new CustomEvent('sol-world-flask-heal'))
    }
    if(playerCombat.drinkUntil&&now>=playerCombat.drinkUntil){playerCombat.drinkUntil=0;if(flaskProp)flaskProp.visible=false}
    elapsed += delta
    const time = elapsed
    flame.scale.set(0.9 + Math.sin(time * 5) * 0.12, 1 + Math.sin(time * 7) * 0.2, 0.9 + Math.cos(time * 4) * 0.12)
    fireLight.intensity = 19 + Math.sin(time * 8) * 2
    if(plateReady&&greenPlate){greenPlate.rotation.y+=delta*.35;greenPlate.userData.glow.intensity=4+Math.sin(time*3)*2;if(playerRig.position.distanceTo(greenPlate.position)<2.1&&!advanceSent){advanceSent=true;document.dispatchEvent(new CustomEvent('sol-world-floor-advance',{detail:{floor:towerState.floor}}))}}
    const paused=document.body.classList.contains('menu-open')||document.body.classList.contains('loot-open')
    if(activeRegion==='tower'&&!paused){updateGuardState();updatePlayerSwing(now);updateEnemies(now,delta,time)} else if(activeRegion!=='tower'){playerCombat.guardActive=false;playerCombat.swing=null;targetRing.visible=false;playerCombat.drinkUntil=0;if(flaskProp)flaskProp.visible=false}
    combatEffects.forEach((effect,index)=>{effect.age+=delta;const progress=Math.min(1,effect.age/effect.life);effect.mesh.scale.setScalar(1+progress*.55);effect.mesh.material.opacity=1-progress;if(progress>=1){effect.mesh.parent?.remove(effect.mesh);effect.mesh.geometry.dispose();effect.mesh.material.dispose();combatEffects.splice(index,1)}})
    world.rotation.y = localStorage.getItem('sol-invictus-reduced-motion') === 'true' ? 0 : Math.sin(time * 0.09) * 0.01
    let dodgingNow=false,swingingNow=false,movingNow=false,runningNow=false,drinkingNow=false
    if (!paused && !isInputFocused() && ['citadel','forest','tower'].includes(activeRegion)) {
      let dx = 0, dz = 0
      if (directions.has('KeyW') || directions.has('ArrowUp')) dz -= 1
      if (directions.has('KeyS') || directions.has('ArrowDown')) dz += 1
      if (directions.has('KeyA') || directions.has('ArrowLeft')) dx -= 1
      if (directions.has('KeyD') || directions.has('ArrowRight')) dx += 1
      dodgingNow=activeRegion==='tower'&&now<playerCombat.dodgeUntil
      swingingNow=activeRegion==='tower'&&playerCombat.swing&&now<playerCombat.swing.endsAt
      drinkingNow=activeRegion==='tower'&&now<playerCombat.drinkUntil
      if(dodgingNow){
        const speed=10.4*delta,bx=activeRegion==='tower'?9:8.2
        playerRig.position.x+=playerCombat.dodgeDir.x*speed
        playerRig.position.z+=playerCombat.dodgeDir.z*speed
        if(activeRegion==='tower')clampTowerPosition(1.15)
        else{playerRig.position.x=THREE.MathUtils.clamp(playerRig.position.x,-bx,bx);playerRig.position.z=THREE.MathUtils.clamp(playerRig.position.z,-9,9)}
        const dodgeAngle=Math.atan2(playerCombat.dodgeDir.x,playerCombat.dodgeDir.z)+Math.PI
        playerRig.rotation.y=dodgeAngle;playerRig.userData.turnTarget=dodgeAngle
        movingNow=true
        document.dispatchEvent(new CustomEvent('sol-world-position',{detail:{x:Math.round(50+playerRig.position.x*5.4),y:Math.round(50+playerRig.position.z*7.5),scene:activeRegion}}))
      } else {
        if (moveTarget && !dx && !dz) {
          const distance=Math.hypot(moveTarget.x-playerRig.position.x,moveTarget.z-playerRig.position.z)
          if(distance<0.12)moveTarget=null
          else {dx=(moveTarget.x-playerRig.position.x)/distance;dz=(moveTarget.z-playerRig.position.z)/distance}
        } else if(dx||dz)moveTarget=null
        movingNow=Boolean(dx||dz)
        runningNow=movingNow&&!drinkingNow&&(directions.has('ShiftLeft')||directions.has('ShiftRight'))
        if(movingNow){
          const length=Math.hypot(dx,dz)
          let speed=(activeRegion==='tower'?4.5:3.3)*(runningNow?1.55:1)
          if(activeRegion==='tower'){if(playerCombat.guardActive)speed*=.56;if(swingingNow)speed*=.45;if(drinkingNow)speed*=.45}
          const nx=playerRig.position.x+dx/length*speed*delta,nz=playerRig.position.z+dz/length*speed*delta
          if(activeRegion==='tower'){playerRig.position.x=nx;playerRig.position.z=nz;clampTowerPosition(1.15)}
          else{const bound=activeRegion==='forest'?24:8.2;playerRig.position.x=THREE.MathUtils.clamp(nx,-bound,bound);playerRig.position.z=THREE.MathUtils.clamp(nz,-4.2,activeRegion==='forest'?24:4.7)}
          playerRig.userData.turnTarget=Math.atan2(dx,dz)+Math.PI
          document.dispatchEvent(new CustomEvent('sol-world-position',{detail:{x:Math.round(50+playerRig.position.x*5.4),y:Math.round(50+playerRig.position.z*7.5),scene:activeRegion}}))
        }
      }
      if(activeRegion==='tower'&&!dodgingNow&&!swingingNow&&typeof playerRig.userData.turnTarget==='number'){
        const diff=Math.atan2(Math.sin(playerRig.userData.turnTarget-playerRig.rotation.y),Math.cos(playerRig.userData.turnTarget-playerRig.rotation.y))
        playerRig.rotation.y+=diff*Math.min(1,delta*13)
      }
      if(dodgingNow)playPlayerAnimation('Roll')
      else if(swingingNow&&activeRegion==='tower'&&playerAnimator.actions.has('attack'))playPlayerAnimation('Attack')
      else if(drinkingNow)playPlayerAnimation(movingNow?'Walk':'Idle')
      else playPlayerAnimation(movingNow?(runningNow?'Run':'Walk'):'Idle')
    }
    const follow=1-Math.exp(-delta*5.2)
    const focus=activeRegion==='tower'?nearestEnemy():null
    const focusBias=focus?THREE.MathUtils.clamp((focus.position.x-playerRig.position.x)*.1,-1.4,1.4):0
    camera.position.x += ((playerRig.position.x+focusBias) - camera.position.x) * follow
    camera.position.z += ((activeRegion==='tower'?playerRig.position.z+roomRadius*.95:activeRegion==='forest'?playerRig.position.z+13:12)-camera.position.z)*follow
    camera.position.y += ((activeRegion==='tower'?(roomBoss?10.5:8.2):4.5)-camera.position.y)*follow
    const shaken=performance.now()<cameraKickUntil
    camera.lookAt(playerRig.position.x+focusBias*.6+(shaken?(Math.random()-.5)*.12:0),1.3+(shaken?(Math.random()-.5)*.1:0),playerRig.position.z-(activeRegion==='tower'?(roomBoss?3.8:2.8):2.3))
    renderer.render(scene, camera)
    updateEnemyLabels()
  }
  document.addEventListener('sol-graphics-quality', event => {
    renderer.setPixelRatio(event.detail === 'low' ? 1 : Math.min(devicePixelRatio || 1, 1.5))
    renderer.shadowMap.enabled = event.detail !== 'low'
    resize()
  })
  animate()
  document.dispatchEvent(new CustomEvent('sol-world-scene-ready'))
}
