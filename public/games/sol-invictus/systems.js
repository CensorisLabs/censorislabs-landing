(() => {
  const menu = document.querySelector('.side')
  const main = document.querySelector('main')
  if (!menu || !main) return
  const plaza = document.createElement('section')
  plaza.className = 'world-window'
  plaza.innerHTML = '<div class="world-scene-caption"><span>✦ SOL CITADEL · SUNWARD HALL</span><span class="world-online-count">GATE OPEN</span></div><div class="world-services"><button data-service="market">SUN MARKET<small>Merchant Elian</small></button><button data-service="quests">NOTICEBOARD<small>Cartographer Nera</small></button><button data-service="mapview">ENTER THE TOWER<small>Fight floor guardians</small></button></div><div class="world-interaction" role="status">Move with WASD or arrow keys · Visit a marked service</div>'
  document.querySelector('#hall .intro').after(plaza)
  const plazaStyles = document.createElement('style')
  plazaStyles.textContent = '.world-window{position:relative;isolation:isolate;height:min(54vh,530px);min-height:350px;margin:22px 0;border:1px solid #786b4d;overflow:hidden;background:#11120f}.world-scene.in-world-window{position:absolute;inset:0;width:100%;height:100%;z-index:0;opacity:1}.world-scene-caption,.world-interaction,.world-services{position:absolute;z-index:2}.world-scene-caption{top:0;left:0;right:0;display:flex;justify-content:space-between;padding:13px 16px;background:linear-gradient(#10110ee8,transparent);font:10px ui-monospace,monospace;letter-spacing:.12em;color:#f0d79b}.world-online-count{color:#c4ce9d}.world-services{left:16px;top:68px;display:grid;gap:8px}.world-services button{min-width:155px;text-align:left;padding:9px 12px;border:1px solid #9f8755;background:#15150fdd;color:#f0d79b;font:10px ui-monospace,monospace;letter-spacing:.08em}.world-services small{display:block;margin-top:4px;color:#c2b9a4;font:11px Georgia,serif;letter-spacing:0}.world-interaction{left:50%;bottom:14px;transform:translateX(-50%);max-width:90%;padding:8px 12px;background:#11120fdd;border:1px solid #514a38;color:#e5d3aa;font:12px Georgia,serif;text-align:center;white-space:nowrap}.world-window~.actions{position:relative}@media(max-width:700px){.world-window{height:420px}.world-services{left:8px;top:55px}.world-services button{min-width:130px;padding:8px}.world-interaction{font-size:11px;white-space:normal;width:max-content}}'
  document.head.append(plazaStyles)
  const mapArt=document.querySelector('#mapview .map')
  if(mapArt){mapArt.insertAdjacentHTML('afterbegin','<svg class="world-atlas-art" viewBox="0 0 900 500" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="land" x2=".1" y2="1"><stop stop-color="#798064" stop-opacity=".22"/><stop offset="1" stop-color="#20291f" stop-opacity=".04"/></linearGradient></defs><path d="M40 252 130 112 264 72 372 104 485 58 632 92 822 64 862 223 805 405 670 440 518 399 378 445 218 409 72 363Z" fill="url(#land)" stroke="#c4b88c" stroke-opacity=".24"/><path d="M158 324Q260 291 380 245T520 163Q631 128 767 139M380 245Q454 322 546 365T739 360M520 163Q568 222 622 276T739 360M380 245Q460 243 622 276" fill="none" stroke="#c4b88c" stroke-width="5" stroke-opacity=".28"/><path d="M158 324Q260 291 380 245T520 163Q631 128 767 139M380 245Q454 322 546 365T739 360M520 163Q568 222 622 276T739 360" fill="none" stroke="#e2c881" stroke-width="1.5" stroke-dasharray="7 10" stroke-opacity=".7"/><g fill="#d7c798" fill-opacity=".5" font-family="Georgia" font-size="15" letter-spacing="2"><text x="83" y="203">ASHEN OUTSKIRTS</text><text x="655" y="92">FROSTBOUND REACH</text><text x="570" y="430">SUNKEN SANCTUM</text><text x="686" y="305">ECLIPSE WASTES</text></g><g fill="#d2c59d" fill-opacity=".2"><path d="m692 109 31-55 31 55zm44 0 21-38 21 38zm-650 85 20-37 20 37zm33 1 15-28 15 28z"/><path d="M606 319q28-45 60 0-3 24-30 28-27-4-30-28zm48 4q28-45 60 0-3 24-30 28-27-4-30-28z"/></g></svg>');const mapStyle=document.createElement('style');mapStyle.textContent='.world-atlas-art{position:absolute;inset:0;width:100%;height:100%;z-index:0}.map .pin{z-index:1}.map-zone-name{position:absolute;z-index:1;padding:5px 8px;border:1px dashed #b2a77f66;background:#141710cc;color:#c4b88c;font:9px ui-monospace,monospace;letter-spacing:.08em}.map-zone-sanctum{left:54%;bottom:16%}.map-zone-wastes{right:10%;top:49%}@media(max-width:740px){.map-zone-name{font-size:8px;padding:4px 5px}}';document.head.append(mapStyle);const sanctum=document.createElement('span');sanctum.className='map-zone-name map-zone-sanctum';sanctum.textContent='SUNKEN SANCTUM · SEALED';const wastes=document.createElement('span');wastes.className='map-zone-name map-zone-wastes';wastes.textContent='ECLIPSE WASTES · SEALED';mapArt.append(sanctum,wastes)}
  const worldCanvas = document.querySelector('#world-scene')
  if (worldCanvas) { worldCanvas.classList.remove('in-world-window'); document.body.prepend(worldCanvas) }
  const enterTower = () => { document.body.classList.remove('menu-open'); document.dispatchEvent(new CustomEvent('sol-travel-region',{detail:'tower'})); document.dispatchEvent(new CustomEvent('sol-tower-enter')) }
  plaza.addEventListener('click', event => {
    const service = event.target.closest('[data-service]')
    if (!service) return
    const message = { market: 'Elian welcomes you to the Sun Market.', quests: 'Nera has marked new roads on the noticeboard.', mapview: 'Orro opens the tower gate. Step into the arena.' }
    plaza.querySelector('.world-interaction').textContent = message[service.dataset.service]
    if (service.dataset.service === 'market') activate('shop')
    if (service.dataset.service === 'quests') activate('quests')
    if (service.dataset.service === 'mapview') enterTower()
  })
  const pages = [
    ['character', '♙', 'Character', '<div class="eyebrow">WAYFARER RECORD</div><h1>Character</h1><p class="intro">Shape your place in the Sunward Marches. Your save stays in this browser; sign in at the Gathering Hall to sync it online.</p><div class="cards"><article class="card"><div class="eyebrow">LEVEL</div><strong id="si-level">1</strong><span class="muted">Gained from discoveries and quests</span></article><article class="card"><div class="eyebrow">TOWER RANK</div><strong id="si-rank">Wayfarer</strong><span class="muted">Your highest floor reached</span></article><article class="card"><div class="eyebrow">COLLECTION</div><strong id="si-items">0 keepsakes</strong><span class="muted">Materials and crafted mementos</span></article></div><label class="muted">Wayfarer name <input id="si-name" maxlength="24" placeholder="Choose a name"></label><button class="action" id="si-name-save">Save name</button><div class="rule"><div class="eyebrow">INVENTORY</div><div class="feed" id="si-inventory"></div></div>'],
    ['quests', '◇', 'Quest board', '<div class="eyebrow">CITADEL NOTICEBOARD</div><h1>Quest board</h1><p class="intro">Short tasks lead you to new landmarks and provide materials for the workshop.</p><div class="cards" id="si-quests"></div>'],
    ['workshop', '⌂', 'Workshop', '<div class="eyebrow">THE OLD FOUNDRY</div><h1>Wayfarer workshop</h1><p class="intro">Turn materials from your travels into useful expedition supplies.</p><div class="cards" id="si-recipes"></div><p class="muted" id="si-workshop-note">Gather materials by completing field quests.</p>'],
    ['forestTrail', '♧', 'Moonveil Forest', '<div class="eyebrow">THE MOONVEIL ROAD · GATHERING REGION</div><h1>Moonveil Forest</h1><p class="intro">Silver light settles between the old trees. Gather moonleaf and sun shards from three quiet clearings, then return to the workshop.</p><div class="cards"><article class="card"><div class="eyebrow">NORTH CLEARING</div><strong>Moonleaf hollow</strong><p class="muted">A pale herb grows where roots shelter the rain.</p><button class="action" data-harvest="north">Gather Moonleaf</button></article><article class="card"><div class="eyebrow">WATERFALL PATH</div><strong>Sunlit stones</strong><p class="muted">A warm mineral glints beneath the falling water.</p><button class="action" data-harvest="falls">Gather Sun shard</button></article><article class="card"><div class="eyebrow">OLD WATCHTREE</div><strong>Silkwood nest</strong><p class="muted">A few strands of strong thread cling to the bark.</p><button class="action" data-harvest="tree">Gather Old thread</button></article></div><div class="rule"><span class="eyebrow">TRAIL NOTES</span><div class="feed" id="si-forest-log"><div>The forest is still. Choose a clearing to explore.</div></div></div><button class="quiet" id="forest-return">Return to Sol Citadel</button>'],
    ['shop', '◇', 'Citadel shop', '<div class="eyebrow">SOL CITADEL · THE SUN MARKET</div><h1>General shop</h1><p class="intro">Trade sun shards for expedition supplies and appearance items. Cosmetics have no gameplay advantage.</p><div class="tag">YOUR SUN SHARDS · <span id="si-wallet">0</span></div><div class="cards" id="si-shop"></div><div class="rule"><div class="eyebrow">WARDROBE</div><p class="muted">Equipped look · <strong id="si-look">Wayfarer clothes</strong></p><div class="feed" id="si-wardrobe"></div></div><div class="rule"><div class="eyebrow">RESTORATION BENCH</div><h2>Repair travel-worn gear</h2><p class="muted">Repairs restore appearance condition only and cost 5 sun shards. They do not change character power.</p><p id="si-condition">No mantle to restore.</p><button class="quiet" id="si-repair">Restore mantle · 5 shards</button></div>'],
    ['options', '⚙', 'Options', '<div class="eyebrow">WAYFARER SETTINGS</div><h1>Options</h1><p class="intro">Adjust the browser experience for your device.</p><div class="cards"><article class="card"><div class="eyebrow">WORLD DETAIL</div><strong>Graphics quality</strong><p class="muted">Use fewer lighting and shadow effects on slower devices.</p><label><input type="checkbox" id="si-low-graphics"> Low graphics mode</label></article><article class="card"><div class="eyebrow">ACCESSIBILITY</div><strong>Reduced motion</strong><p class="muted">Turn off the slow scene sway and reduce motion.</p><label><input type="checkbox" id="si-reduced-motion"> Reduce motion</label></article><article class="card"><div class="eyebrow">CONTROLS</div><strong>Plaza movement</strong><p class="muted">W A S D or arrow keys to walk. Click a place on the ground to travel there. Press Escape to return to play.</p></article></div><p class="tag">Your preferences are saved in this browser.</p>'],
  ]
  const storeKey = 'sol-invictus-character-v1'
  let state
  try { state = JSON.parse(localStorage.getItem(storeKey)) || {} } catch { state = {} }
  state.name ||= localStorage.getItem('sol-invictus-wayfarer-name') || 'Ashen Pilgrim'
  state.items ||= { 'Moonleaf': 0, 'Sun shard': 0, 'Old thread': 0, 'Dawn tonic': 0, 'Wayfarer mantle': 0 }
  state.quests ||= []
  state.activeQuests ||= {}
  state.forestHarvests ||= []
  state.equippedLook ||= 'Wayfarer clothes'
  state.durability = Number.isFinite(state.durability) ? Math.max(0, Math.min(100, state.durability)) : 100
  state.level ||= 1
  const save = () => {
    let saved = {}
    try { saved = JSON.parse(localStorage.getItem(storeKey)) || {} } catch {}
    state = { ...saved, ...state, items: { ...(saved.items || {}), ...(state.items || {}) } }
    for (const key of ['armory', 'equipped', 'abilities', 'openedChests', 'chests', 'encounters', 'towerXp']) if (saved[key] !== undefined && state[key] === undefined) state[key] = saved[key]
    localStorage.setItem(storeKey, JSON.stringify(state))
    document.dispatchEvent(new CustomEvent('sol-profile-dirty', { detail: JSON.parse(JSON.stringify(state)) }))
  }
  pages.forEach(([id, icon, label, content]) => {
    const button = document.createElement('button')
    button.className = 'nav'
    button.dataset.view = id
    button.textContent = icon + '  ' + label
    menu.append(button)
    const section = document.createElement('section')
    section.className = 'view'
    section.id = id
    section.innerHTML = content
    main.append(section)
  })
  const activate = id => {
    if (id === 'forestTrail') document.dispatchEvent(new CustomEvent('sol-travel-region', { detail: 'forest' }))
    else if (id === 'hall') document.dispatchEvent(new CustomEvent('sol-travel-region', { detail: 'citadel' }))
    document.querySelectorAll('.nav').forEach(button => button.classList.toggle('active', button.dataset.view === id))
    document.querySelectorAll('.view').forEach(page => page.classList.toggle('active', page.id === id))
    history.replaceState(null, '', '#' + id)
    draw()
  }
  document.addEventListener('sol-online-presence', event => {
    const count = event.detail.filter(person => person.scene === 'citadel').length
    const label = plaza.querySelector('.world-online-count')
    if (label) label.textContent = count + (count === 1 ? ' WAYFARER HERE' : ' WAYFARERS HERE')
  })
  document.addEventListener('sol-travel-region', event => {
    const forest = event.detail === 'forest'
    const objective = document.querySelector('.game-hud-objective')
    if (objective) {
      const tower = event.detail === 'tower'
      objective.querySelector('b').textContent = forest ? 'Moonveil Forest' : tower ? 'Tower ascent' : 'Explore Sunward Hall'
      objective.querySelector('small').textContent = forest ? 'Gather moonleaf, sun shards, and old thread' : tower ? 'Defeat the guardians · F strike · G guard · Q ability' : 'Walk to the Wayfinder to enter the tower'
    }
  })
  const hud = document.createElement('div')
  hud.className = 'game-hud'
  hud.innerHTML = '<div class="game-hud-top"><div><b>SOL INVICTUS</b><span id="hud-player">Ashen Pilgrim · Level 1</span></div><button class="hud-menu" type="button">ESC</button></div><div class="game-hud-objective"><span>✦ CURRENT PATH</span><b>Explore Sunward Hall</b><small>Walk to Orro at the tower gate · E interact</small></div><div class="game-vitals"><div><span>VITALITY <b id="hud-health-value">100 / 100</b></span><i><b id="hud-health-fill"></b></i></div><div><span>STAMINA <b id="hud-stamina-value">100 / 100</b></span><i><b id="hud-stamina-fill"></b></i></div><button class="hud-flask" data-combat="flask" type="button" title="Drink Ember Flask (R)"><span class="hud-flask-icon" aria-hidden="true"></span><b id="hud-flask-count">3</b><small>/ 3</small><em>R</em></button><small id="hud-target">Explore the Sunward Marches</small></div><div class="game-hotbar"><button class="combat-key" data-combat="attack"><kbd>F</kbd><span>Strike</span></button><button class="combat-key" data-combat="guard"><kbd>G</kbd><span>Guard</span></button><button class="combat-key" data-combat="dodge"><kbd>SPACE</kbd><span>Dodge</span></button><button class="combat-key" data-combat="flask"><kbd>R</kbd><span>Flask</span></button><button class="combat-key" data-combat="ability"><kbd>Q</kbd><span>Ability</span></button><span class="game-controls">WASD Move · Shift Run · E Interact<br>F / LMB Strike · G / RMB Guard (tap Parry) · Space Dodge · R Flask · Q Ability</span></div>'
  document.body.append(hud)
  const onlinePanel=document.querySelector('.online-hall')
  if(onlinePanel){const chat=document.createElement('section');chat.className='game-chat';chat.innerHTML='<div class="game-chat-head"><b>CHAT</b><button type="button" aria-expanded="true">−</button></div>';[onlinePanel.querySelector('.online-status'),onlinePanel.querySelector('.online-chat'),onlinePanel.querySelector('.online-send')].forEach(node=>node&&chat.append(node));document.body.append(chat);chat.querySelector('button').addEventListener('click',()=>{const collapsed=chat.classList.toggle('collapsed');chat.querySelector('button').setAttribute('aria-expanded',String(!collapsed));chat.querySelector('button').textContent=collapsed?'+':'−'})}
  const hudStyle = document.createElement('style')
  hudStyle.textContent = 'html,body{width:100%;height:100%;overflow:hidden}.shell{position:static;max-width:none;height:100%;padding:0;background:none}.top{display:none}.layout{display:none}.world-window{position:fixed;inset:0;z-index:1;height:auto;min-height:0;margin:0;border:0;background:transparent;pointer-events:none}.world-window>*{display:none}.world-scene{position:fixed;inset:0;width:100%;height:100%;z-index:0;opacity:1;pointer-events:auto}.game-hud{position:fixed;inset:0;z-index:3;pointer-events:none;color:#eee8d8;font:12px ui-monospace,monospace}.game-hud-top{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;padding:17px 24px;background:linear-gradient(#0b0c0be8,transparent);pointer-events:auto}.game-hud-top b{display:block;color:#e5c17e;letter-spacing:.16em}.game-hud-top span{display:block;color:#ccc2ad;margin-top:4px}.hud-menu,.game-hotbar button{border:1px solid #786b4d;background:#15150fe8;color:#f0d79b;padding:10px 14px;font:inherit;cursor:pointer}.game-hud-objective{position:absolute;top:85px;right:24px;width:270px;padding:14px;background:#12130fd9;border:1px solid #61583f}.game-hud-objective span,.game-hud-objective small,.game-hud-objective b{display:block}.game-hud-objective span{color:#e5c17e;font-size:9px;letter-spacing:.12em}.game-hud-objective b{margin:8px 0;font:16px Georgia,serif}.game-hud-objective small{color:#bbb29f;line-height:1.5}.game-hotbar{position:absolute;bottom:18px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:7px;padding:8px;background:#10110fd9;border:1px solid #514a38;pointer-events:auto}.game-hotbar button{display:grid;justify-items:center;gap:3px;min-width:74px;padding:8px}.game-hotbar kbd{color:#a89b7b;font-size:9px}.game-hotbar span{font-size:10px}.game-controls{padding:0 10px;color:#ddd2b9;font-size:10px}.game-chat{position:fixed;z-index:4;left:16px;bottom:86px;width:min(330px,calc(100vw - 24px));padding:9px;background:#10110fe8;border:1px solid #62583f;pointer-events:auto;color:#eee8d8}.game-chat-head{display:flex;align-items:center;justify-content:space-between;color:#e5c17e;font:10px ui-monospace,monospace;letter-spacing:.1em}.game-chat-head button{width:26px;height:24px;border:1px solid #65583a;background:#191912;color:#e5c17e}.game-chat .online-status{font:10px ui-monospace,monospace;margin:4px 0}.game-chat .online-chat{max-height:86px;min-height:42px;overflow:auto;margin:5px 0;font-size:11px}.game-chat .online-chat div{padding:3px 7px;border-left:1px solid #766541;background:transparent}.game-chat .online-send{display:flex;align-items:end;gap:5px}.game-chat .online-send label{display:grid;gap:2px;flex:1;font-size:10px}.game-chat .online-send input{width:100%;min-width:0;height:30px;padding:4px 7px;background:#171812;border:1px solid #514a38;color:#eee8d8}.game-chat .online-send button{padding:5px 8px;font-size:10px}.game-chat.collapsed .online-status,.game-chat.collapsed .online-chat,.game-chat.collapsed .online-send{display:none}.menu-open .top{display:flex;position:fixed;z-index:6;top:8%;left:10%;right:10%;padding:12px 22px;background:#11120f;border:1px solid #514a38}.menu-open .layout{display:grid;position:fixed;z-index:5;inset:14% 10% 8%;grid-template-columns:190px minmax(0,1fr);gap:20px;padding:20px;background:#11120ff5;border:1px solid #786b4d;overflow:hidden}.menu-open .side{display:grid;overflow:auto}.menu-open main{overflow:auto;padding-right:8px}.menu-open .view.active{min-height:100%}.menu-open .world-window,.menu-open .game-hud-objective,.menu-open .game-hotbar{display:none}@media(max-width:760px){.game-chat{left:8px;bottom:70px;width:250px}.game-chat .online-chat{max-height:60px}.game-hud-objective{top:72px;right:10px;width:190px}.game-controls{display:none}.game-hotbar{bottom:8px;gap:3px}.game-hotbar button{min-width:62px;padding:7px 5px}.menu-open .top{top:3%;left:3%;right:3%}.menu-open .layout{inset:11% 3% 3%;grid-template-columns:1fr;gap:8px;padding:10px}.menu-open .side{display:flex;max-height:50px}.menu-open .profile{display:none}}'
  document.head.append(hudStyle)
  const vitalsStyle=document.createElement('style')
  vitalsStyle.textContent='.game-vitals{position:fixed;z-index:3;left:50%;bottom:76px;transform:translateX(-50%);display:grid;grid-template-columns:repeat(2,minmax(112px,175px));gap:5px 12px;padding:8px 11px;background:#10110fe8;border:1px solid #514a38;color:#eee8d8;font:9px ui-monospace,monospace}.game-vitals>div span{display:flex;justify-content:space-between;color:#d8cba9}.game-vitals>div i{display:block;height:5px;margin-top:4px;background:#343127}.game-vitals>div i b{display:block;width:100%;height:100%;background:#9b5749;transition:width .18s}.game-vitals>div:nth-child(2) i b{background:#82986a}.game-vitals>small{grid-column:1/-1;color:#c7b991;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.menu-open .game-vitals{display:none}@media(max-width:760px){.game-vitals{bottom:67px;grid-template-columns:repeat(2,minmax(90px,1fr));width:min(330px,calc(100vw - 18px));left:50%;gap:5px 8px;padding:6px 8px}.game-vitals>small{font-size:8px}}'
  document.head.append(vitalsStyle)
  const combatUiStyle=document.createElement('style')
  combatUiStyle.textContent='.game-hud-top{background:none!important;padding:14px 22px!important;justify-content:flex-end!important;pointer-events:none!important}.game-hud-top>div{display:none!important}.hud-menu{position:fixed!important;top:15px!important;right:22px!important;border:0!important;background:transparent!important;color:#cdbf9e!important;padding:2px 0!important;font:10px ui-monospace,monospace!important;letter-spacing:.16em!important;opacity:.7;text-shadow:0 1px 3px #000}.hud-menu:hover{opacity:1;color:#f0d79b!important}.game-vitals{top:20px!important;left:24px!important;bottom:auto!important;transform:none!important;display:flex!important;flex-direction:column!important;gap:7px!important;width:min(250px,40vw)!important;padding:0!important;background:transparent!important;border:0!important;color:#eee8d8!important;pointer-events:none!important}.game-vitals>div{display:block!important}.game-vitals>div span{display:none!important}.game-vitals>div i{display:block!important;height:10px!important;margin:0!important;background:rgba(10,10,9,.68)!important;outline:1px solid rgba(0,0,0,.5)!important;overflow:hidden!important}.game-vitals>div i b{display:block!important;height:100%!important;width:100%;transition:width .22s ease!important}.game-vitals>div:nth-child(1) i b{background:linear-gradient(90deg,#7e241d,#c94839 70%,#e06855)!important}.game-vitals>div:nth-child(2){width:84%}.game-vitals>div:nth-child(2) i{height:7px!important}.game-vitals>div:nth-child(2) i b{background:linear-gradient(90deg,#4b6639,#8eab64 75%,#b7cf8a)!important;transition:width .16s linear!important}.game-vitals>small{position:fixed!important;left:50%!important;bottom:150px!important;transform:translateX(-50%)!important;padding:0!important;background:transparent!important;border:0!important;color:#e1d5bb!important;font:10px ui-monospace,monospace!important;letter-spacing:.05em;text-shadow:0 1px 4px #000!important;white-space:nowrap;max-width:64vw;overflow:hidden;text-overflow:ellipsis}.game-hud-objective{top:46px!important;right:22px!important;width:min(290px,34vw)!important;padding:0!important;background:transparent!important;border:0!important;text-align:right!important;text-shadow:0 1px 5px #000;pointer-events:none!important}.game-hud-objective span{color:#c9a86a!important;font-size:9px!important;letter-spacing:.17em!important}.game-hud-objective b{margin:5px 0 4px!important;color:#f2e5c6!important;font:400 19px/1.15 Georgia,serif!important}.game-hud-objective small{color:#c9bea7!important;font-size:10px!important;line-height:1.55!important}.game-hotbar{left:auto!important;right:22px!important;bottom:15px!important;transform:none!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;flex-wrap:wrap!important;gap:4px 10px!important;width:auto!important;max-width:min(400px,58vw)!important;padding:0!important;background:transparent!important;border:0!important;text-align:right;text-shadow:0 1px 3px #000;pointer-events:auto!important}.game-hotbar button{display:inline-flex!important;align-items:center!important;gap:3px!important;min-width:0!important;padding:1px 0!important;border:0!important;background:transparent!important;color:#cfc3a9!important;font:9px ui-monospace,monospace!important;opacity:.82!important;cursor:pointer!important}.game-hotbar button:hover{color:#f0d79b!important;opacity:1!important}.game-hotbar kbd{color:#c9a86a!important;font:9px ui-monospace,monospace!important}.game-hotbar span{font-size:9px!important}.game-controls{padding:0!important;flex-basis:100%!important;color:#b9ad95!important;font:9px/1.55 ui-monospace,monospace!important;letter-spacing:.02em}.game-chat{left:20px!important;bottom:16px!important;width:min(295px,calc(100vw - 30px))!important;padding:0!important;background:transparent!important;border:0!important;color:#e7dfcb!important;font:11px/1.45 ui-monospace,monospace!important;text-shadow:0 1px 3px #000;pointer-events:auto!important;opacity:.92}.game-chat-head{justify-content:flex-start!important;gap:8px!important;border:0!important;color:#c9a86a!important;font-size:9px!important;letter-spacing:.16em!important;opacity:.72}.game-chat-head button{width:auto!important;height:auto!important;padding:0 2px!important;border:0!important;background:transparent!important;color:#c9a86a!important;font-size:10px!important}.game-chat .online-status{font-size:9px!important;color:#a99e86!important;margin:2px 0 3px!important}.game-chat .online-chat{max-height:82px!important;min-height:0!important;margin:2px 0!important;overflow:auto!important;font-size:11px!important;scrollbar-width:none;mask-image:linear-gradient(transparent,#000 28%)}.game-chat .online-chat::-webkit-scrollbar{display:none}.game-chat .online-send{gap:6px!important;align-items:center!important;margin-top:4px!important}.game-chat .online-send label{display:block!important;flex:1!important;gap:0!important;font-size:0!important}.game-chat .online-send input{width:100%!important;min-height:0!important;height:25px!important;padding:2px 1px!important;border:0!important;border-bottom:1px solid rgba(201,168,106,.34)!important;border-radius:0!important;background:transparent!important;color:#eee8d8!important;font:11px ui-monospace,monospace!important}.game-chat .online-send input::placeholder{color:#948a73!important}.game-chat .online-send button{min-height:0!important;padding:2px 3px!important;border:0!important;background:transparent!important;color:#c9a86a!important;font:10px ui-monospace,monospace!important}.menu-open .game-vitals,.menu-open .game-hotbar,.menu-open .game-hud-objective,.menu-open .game-chat{display:none!important}@media(max-width:760px){.game-vitals{top:14px!important;left:14px!important;width:42vw!important;gap:5px!important}.game-vitals>div i{height:8px!important}.game-vitals>div:nth-child(2) i{height:6px!important}.game-hud-objective{top:36px!important;right:14px!important;width:46vw!important}.game-hud-objective b{font-size:15px!important}.game-hud-objective small{font-size:9px!important}.game-chat{left:12px!important;bottom:12px!important;width:44vw!important;font-size:9px!important}.game-chat .online-chat{max-height:54px!important;font-size:9px!important}.game-hotbar{right:12px!important;bottom:10px!important;max-width:50vw!important;gap:2px 7px!important}.game-controls{font-size:8px!important}.game-vitals>small{bottom:104px!important;font-size:9px!important}}'
  const flaskHudStyle=document.createElement('style')
  flaskHudStyle.textContent='.game-vitals .hud-flask{display:inline-flex!important;align-items:center!important;gap:5px!important;align-self:flex-start!important;width:auto!important;margin:1px 0 0!important;padding:0!important;border:0!important;background:transparent!important;color:#e7c987!important;font:11px ui-monospace,monospace!important;line-height:1!important;text-shadow:0 1px 3px #000;cursor:pointer!important;pointer-events:auto!important;opacity:.96}.game-vitals .hud-flask .hud-flask-icon{display:inline-block!important;width:9px!important;height:13px!important;border-radius:2px 2px 4px 4px!important;background:linear-gradient(#f3d27e 0 28%,#d9862f 28% 100%)!important;outline:1px solid rgba(0,0,0,.55)!important;box-shadow:0 0 6px rgba(240,160,60,.35)!important}.game-vitals .hud-flask b{font:700 12px ui-monospace,monospace!important;color:#f6d992!important;min-width:7px;text-align:center}.game-vitals .hud-flask small{font:9px ui-monospace,monospace!important;color:#b9ad95!important;padding:0!important;position:static!important}.game-vitals .hud-flask em{font-style:normal!important;font-size:8px!important;letter-spacing:.08em!important;color:#a99e86!important;margin-left:2px}.game-vitals .hud-flask.empty{opacity:.42}.game-vitals .hud-flask.empty .hud-flask-icon{background:#5b5142!important;box-shadow:none!important}.game-vitals .hud-flask.drinking .hud-flask-icon{box-shadow:0 0 10px #f8d47a!important}'
  const hurtStyle=document.createElement('style')
  hurtStyle.textContent='.game-hurt-flash{position:fixed;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 130px rgba(178,42,28,.55);opacity:0;transition:opacity .32s ease}.game-hurt-flash.on{opacity:1;transition:opacity .04s ease}'
  document.head.append(combatUiStyle, flaskHudStyle, hurtStyle)
  const hurtFlash=document.createElement('div');hurtFlash.className='game-hurt-flash';document.body.append(hurtFlash)
  let hurtFlashTimer=0
  document.addEventListener('sol-world-enemy-hit',event=>{if(Number(event.detail?.damage)>0){hurtFlash.classList.add('on');clearTimeout(hurtFlashTimer);hurtFlashTimer=setTimeout(()=>hurtFlash.classList.remove('on'),120)}})
  const openMenu = id => { document.body.classList.add('menu-open'); activate(id || 'hall') }
  const toggleMenu = () => document.body.classList.contains('menu-open') ? document.body.classList.remove('menu-open') : openMenu(localStorage.getItem('sol-invictus-region')==='tower'?'towerView':localStorage.getItem('sol-invictus-region')==='forest'?'forestTrail':'hall')
  document.addEventListener('sol-npc-interact', event => {
    const { name, service } = event.detail
    hud.querySelector('.game-hud-objective b').textContent = name
    if(service==='towerPortal'){document.body.classList.remove('menu-open');document.dispatchEvent(new CustomEvent('sol-travel-region',{detail:'tower'}));document.dispatchEvent(new CustomEvent('sol-tower-enter'));return}
    if(service==='catQuest'){hud.querySelector('.game-hud-objective small').textContent='Mara asks you to find Pip near the old fountain.';document.dispatchEvent(new CustomEvent('sol-cat-quest-started'));return}
    if(service==='catFound'){document.dispatchEvent(new CustomEvent('sol-cat-found'));return}
    if(service==='dailyReward'){document.dispatchEvent(new CustomEvent('sol-daily-reward-request'));return}
    hud.querySelector('.game-hud-objective small').textContent = 'Opening the ' + (service === 'shop' ? 'Sun Market' : 'noticeboard')
    openMenu(service)
  })
  hud.querySelector('.hud-menu').addEventListener('click', toggleMenu)
  hud.querySelectorAll('[data-quick]').forEach(button => button.addEventListener('click', () => openMenu(button.dataset.quick)))
  hud.querySelectorAll('[data-combat]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.combat;if(action==='attack')document.dispatchEvent(new CustomEvent('sol-world-attack-request'));else if(action==='flask')document.dispatchEvent(new CustomEvent('sol-world-flask-request'));else if(action==='guard')document.dispatchEvent(new CustomEvent('sol-world-guard-request'));else if(action==='dodge')document.dispatchEvent(new CustomEvent('sol-world-dodge-request'));else document.dispatchEvent(new CustomEvent('sol-world-ability'))}))
  document.addEventListener('sol-tower-enter',()=>{hud.querySelector('.game-hud-objective b').textContent='Tower floor '+(window.solInvictus?.state.floor||1);hud.querySelector('.game-hud-objective small').textContent='F strike · hold G to guard · tap G to parry · Space dodge · Q ability · R flask'})
  document.addEventListener('sol-world-floor-state',event=>{if(localStorage.getItem('sol-invictus-region')!=='tower')return;const detail=event.detail||{};hud.querySelector('.game-hud-objective b').textContent=detail.boss?'Floor '+detail.floor+' · '+detail.boss:'Tower floor '+detail.floor;if(detail.cleared)hud.querySelector('.game-hud-objective small').textContent=detail.chestRequired&&!detail.chestOpened?'Walk to the boss chest and press E to open it.':'Step onto the glowing green plate to ascend.';else hud.querySelector('.game-hud-objective small').textContent='Defeat '+(detail.foes?.length||0)+' guardians · F strike · G guard / tap parry · Space dodge · R flask'})
  document.addEventListener('sol-world-combat-state',event=>{const state=event.detail||{},health=Math.max(0,Math.min(100,state.health??100)),stamina=Math.max(0,Math.min(100,state.stamina??100));hud.querySelector('#hud-health-value').textContent=health+' / 100';hud.querySelector('#hud-health-fill').style.width=health+'%';hud.querySelector('#hud-stamina-value').textContent=stamina+' / 100';hud.querySelector('#hud-stamina-fill').style.width=stamina+'%';const flaskCharges=Math.max(0,Number(state.flaskCharges??3)),flaskMax=Math.max(1,Number(state.flaskMax??3)),flaskButton=hud.querySelector('.hud-flask');if(flaskButton){hud.querySelector('#hud-flask-count').textContent=flaskCharges;flaskButton.querySelector('small').textContent='/ '+flaskMax;flaskButton.classList.toggle('empty',flaskCharges<=0)}const inTower=localStorage.getItem('sol-invictus-region')==='tower';hud.querySelector('#hud-target').textContent=inTower?(state.cleared?'Floor cleared · claim the chest or ascend':state.enemy?(state.enemy+' · '+Math.max(0,state.enemyHealth)+' / '+state.enemyMax+' vitality'):'Ready for the ascent'):'Explore the Sunward Marches'})
  document.addEventListener('sol-world-enemy-telegraph',event=>{const detail=event.detail||{},move=detail.moveName?detail.moveName+(detail.pattern?' ('+detail.pattern+')':''):'';hud.querySelector('.game-hud-objective small').textContent=(detail.name||'Enemy')+(move?': '+move:' is winding up')+' · hold G to guard, tap G to parry, or Space to dodge'})
  document.addEventListener('sol-world-guard-perfect',()=>{hud.querySelector('.game-hud-objective small').textContent='Parry! Riposte now with F or click for bonus damage.'})
  document.addEventListener('sol-world-enemy-interrupted',event=>{hud.querySelector('.game-hud-objective small').textContent='Finisher! '+(event.detail?.enemy||'Enemy')+' staggered.'})
  document.addEventListener('sol-world-flask-start',()=>{const button=hud.querySelector('.hud-flask');if(button){button.classList.add('drinking');setTimeout(()=>button.classList.remove('drinking'),700)}hud.querySelector('.game-hud-objective small').textContent='Drinking from the Ember Flask…'})
  document.addEventListener('sol-world-flask-used',event=>{hud.querySelector('.game-hud-objective small').textContent='Ember Flask restores vitality · '+Math.max(0,Number(event.detail?.charges??0))+' charges left'})
  document.addEventListener('sol-world-flask-empty',event=>{const reason=event.detail?.reason;hud.querySelector('.game-hud-objective small').textContent=reason==='full'?'Vitality is already full.':reason==='empty'?'Ember Flask is empty. Rest or climb a new floor to refill it.':reason==='busy'?'Finish your current action before drinking.':'Ember Flask is not ready.'})
  document.addEventListener('sol-world-interact',()=>{hud.querySelector('.game-hud-objective small').textContent='Walk close to the chest or green plate · press E'})
  document.addEventListener('sol-world-chest-interact',()=>{hud.querySelector('.game-hud-objective small').textContent='Opening the boss cache…'})
  document.addEventListener('sol-daily-reward-result',event=>{hud.querySelector('.game-hud-objective b').textContent=event.detail?.title||'Daily provision';hud.querySelector('.game-hud-objective small').textContent=event.detail?.message||''})
  document.addEventListener('sol-cat-found-result',event=>{hud.querySelector('.game-hud-objective b').textContent=event.detail?.title||'Pip found';hud.querySelector('.game-hud-objective small').textContent=event.detail?.message||''})
  document.addEventListener('keydown', event => {
    const typing = event.target && event.target.closest && event.target.closest('input,textarea,select,[contenteditable="true"]')
    if (typing) return
    if (event.key === 'Escape') { event.preventDefault(); if(document.body.classList.contains('loot-open'))return; toggleMenu(); return }
    const tabs = { Digit1: 'towerView', Digit2: 'mapview', Digit3: 'quests', Digit4: 'shop' }
    if (tabs[event.code]) { event.preventDefault(); openMenu(tabs[event.code]) }
  })
  const lowGraphics = document.querySelector('#si-low-graphics')
  const reducedMotion = document.querySelector('#si-reduced-motion')
  if (lowGraphics && reducedMotion) {
    lowGraphics.checked = localStorage.getItem('sol-invictus-low-graphics') === 'true'
    reducedMotion.checked = localStorage.getItem('sol-invictus-reduced-motion') === 'true'
    lowGraphics.addEventListener('change', () => { localStorage.setItem('sol-invictus-low-graphics', String(lowGraphics.checked)); document.dispatchEvent(new CustomEvent('sol-graphics-quality', { detail: lowGraphics.checked ? 'low' : 'high' })) })
    reducedMotion.addEventListener('change', () => localStorage.setItem('sol-invictus-reduced-motion', String(reducedMotion.checked)))
  }
  pages.forEach(([id]) => menu.querySelector('[data-view="' + id + '"]').addEventListener('click', () => activate(id)))
  document.querySelectorAll('[data-go="towerView"]').forEach(button => button.addEventListener('click', enterTower))
  const counts = () => Object.entries(state.items).filter(([, count]) => count > 0).map(([item, count]) => item + ' × ' + count)
  const draw = () => {
    const level = Math.max(state.level, Number(document.querySelector('#level')?.textContent || 1))
    const hudPlayer = document.querySelector('#hud-player')
    if (hudPlayer) hudPlayer.textContent = state.name + ' · Level ' + level
    document.querySelector('#si-level').textContent = level
    document.querySelector('#si-rank').textContent = level > 6 ? 'Dawnkeeper' : level > 3 ? 'Pathfinder' : 'Wayfarer'
    document.querySelector('#si-items').textContent = counts().length + ' keepsakes · ' + (state.armory?.length || 0) + ' gear'
    const inventory = document.querySelector('#si-inventory')
    inventory.replaceChildren()
    ;(counts().length ? counts() : ['Your pack is empty. Take a field quest to begin gathering.']).forEach(text => { const row = document.createElement('div'); row.textContent = text; inventory.append(row) })
    document.querySelector('#si-name').value = state.name
    document.querySelector('#si-quests').innerHTML = [
      ['Moonlit samples', 'Gather from all 3 Moonveil clearings.', 'Moonleaf', 3, 'A field note and 18 sun shards'],
      ['Mend the old banner', 'Collect 2 Old thread from the citadel quarter.', 'Old thread', 2, 'A Wayfarer mantle'],
      ['A small dawn', 'Visit the tower portal twice to recover its old light.', 'Sun shard', 2, 'A Dawn tonic'],
    ].map(([title, description, item, goal, reward]) => {
      const done = state.quests.includes(title), active = state.activeQuests[title]
      return '<article class="card"><div class="eyebrow">' + (done ? 'COMPLETED' : active ? 'IN PROGRESS · ' + active + '/' + goal : 'AVAILABLE') + '</div><strong>' + title + '</strong><p class="muted">' + description + '</p><button class="action" data-quest="' + title + '" ' + (done || active ? 'disabled' : '') + '>' + (done ? 'Recorded' : active ? 'Visit the marked region' : 'Accept quest') + '</button><p class="tag">REWARD · ' + reward + '</p></article>'
    }).join('')
    document.querySelector('#si-recipes').innerHTML = [
      ['Dawn tonic', 'A restorative draught for a long expedition.', 'Sun shard', 2],
      ['Wayfarer mantle', 'A warm travel cloak stitched with old thread.', 'Old thread', 2],
    ].map(([name, description, material, cost]) => '<article class="card"><div class="eyebrow">FIELD CRAFT</div><strong>' + name + '</strong><p class="muted">' + description + '</p><p class="tag">' + material + ' × ' + cost + '</p><button class="action" data-craft="' + name + '" data-material="' + material + '" data-cost="' + cost + '">Craft</button></article>').join('')
    document.querySelectorAll('[data-craft]').forEach(button => {
      const name = button.dataset.craft, material = button.dataset.material, cost = Number(button.dataset.cost)
      button.disabled = (state.items[material] || 0) < cost
      button.onclick = () => { if ((state.items[material] || 0) < cost) return; state.items[material] -= cost; state.items[name] = (state.items[name] || 0) + 1; state.level++; save(); draw(); document.querySelector('#si-workshop-note').textContent = name + ' added to your pack.' }
    })
    document.querySelector('#si-wallet').textContent = state.items['Sun shard'] || 0
    document.querySelector('#si-condition').textContent = state.items['Wayfarer mantle'] ? 'Wayfarer mantle condition · ' + state.durability + '%' : 'Purchase a Wayfarer mantle to use the restoration bench.'
    document.querySelector('#si-repair').disabled = !state.items['Wayfarer mantle'] || state.durability >= 100 || (state.items['Sun shard'] || 0) < 5
    document.querySelector('#si-look').textContent = state.equippedLook
    const stock = [['Dawn tonic', 'An expedition supply brewed from moonleaf.', 3, 'supply'], ['Wayfarer mantle', 'A soft travel cloak with an embroidered sun.', 10, 'cosmetic'], ['Sunrise emote', 'A small greeting for the plaza.', 5, 'cosmetic']]
    document.querySelector('#si-shop').innerHTML = stock.map(([name, description, price, kind]) => '<article class="card"><div class="eyebrow">' + kind.toUpperCase() + '</div><strong>' + name + '</strong><p class="muted">' + description + '</p><p class="tag">' + price + ' SUN SHARDS</p><button class="action" data-buy="' + name + '" data-price="' + price + '">Buy</button></article>').join('')
    document.querySelectorAll('[data-buy]').forEach(button => {
      const name = button.dataset.buy, price = Number(button.dataset.price)
      button.disabled = (state.items['Sun shard'] || 0) < price
      button.onclick = () => { if ((state.items['Sun shard'] || 0) < price) return; state.items['Sun shard'] -= price; state.items[name] = (state.items[name] || 0) + 1; if (name === 'Wayfarer mantle' || name === 'Sunrise emote') state.equippedLook = name; save(); draw() }
    })
    const wardrobe = document.querySelector('#si-wardrobe')
    wardrobe.replaceChildren()
    ;['Wayfarer clothes', 'Wayfarer mantle', 'Sunrise emote', 'Ashen Vow', 'Sun-Eater Gold', 'Moonveil Lacquer'].filter(name => name === 'Wayfarer clothes' || state.items[name]).forEach(name => {
      const button = document.createElement('button'); button.className = 'quiet'; button.textContent = (name === state.equippedLook ? '✓ ' : '') + name; button.disabled = name === state.equippedLook; button.onclick = () => { state.equippedLook = name; save(); draw() }; wardrobe.append(button)
    })
  }
  document.querySelector('#si-quests').addEventListener('click', event => {
    const button = event.target.closest('[data-quest]')
    if (!button || state.quests.includes(button.dataset.quest)) return
    const quest = button.dataset.quest
    state.activeQuests[quest] = 0
    save(); activate(quest === 'Moonlit samples' ? 'forestTrail' : 'mapview')
  })
  document.addEventListener('sol-region', event => {
    const region = event.detail
    const target = { 'Moonlit samples': ['forest', 3, { Moonleaf: 3, 'Sun shard': 18 }], 'Mend the old banner': ['citadel', 2, { 'Old thread': 2 }], 'A small dawn': ['tower', 2, { 'Sun shard': 2 }] }
    Object.entries(target).forEach(([quest, [place, goal, rewards]]) => {
      if (!(quest in state.activeQuests) || place !== region) return
      state.activeQuests[quest]++
      if (state.activeQuests[quest] >= goal) {
        Object.entries(rewards).forEach(([item, amount]) => { state.items[item] = (state.items[item] || 0) + amount })
        state.quests.push(quest)
        delete state.activeQuests[quest]
        state.level++
        const note = document.createElement('p'); note.textContent = quest + ' completed. Rewards added to your inventory.'; document.querySelector('#quests').prepend(note)
      }
      save(); draw()
    })
  })
  document.querySelector('#forestTrail').addEventListener('click', event => {
    const button = event.target.closest('[data-harvest]')
    if (!button || state.forestHarvests.includes(button.dataset.harvest)) return
    const rewards = { north: ['Moonleaf', 1], falls: ['Sun shard', 1], tree: ['Old thread', 1] }
    const [item, amount] = rewards[button.dataset.harvest]
    state.items[item] = (state.items[item] || 0) + amount
    state.forestHarvests.push(button.dataset.harvest)
    state.level++
    button.disabled = true
    button.textContent = 'Gathered'
    const row = document.createElement('div'); row.textContent = 'Collected ' + item + ' from Moonveil Forest.'; document.querySelector('#si-forest-log').prepend(row)
    document.dispatchEvent(new CustomEvent('sol-region', { detail: 'forest' }))
    save(); draw()
  })
  document.querySelector('#forest-return').addEventListener('click', () => activate('hall'))
  document.querySelector('#si-repair').addEventListener('click', () => {
    if (!state.items['Wayfarer mantle'] || state.durability >= 100 || (state.items['Sun shard'] || 0) < 5) return
    state.items['Sun shard'] -= 5
    state.durability = 100
    save(); draw()
  })
  document.addEventListener('sol-expedition-cleared', () => {
    if (state.items['Wayfarer mantle'] && state.equippedLook === 'Wayfarer mantle') {
      state.durability = Math.max(0, state.durability - 12)
      save(); draw()
    }
  })
  document.addEventListener('sol-open-forest', () => activate('forestTrail'))
  document.addEventListener('sol-profile-load', event => {
    if (!event.detail || typeof event.detail !== 'object') return
    state = { ...state, ...event.detail, items: { ...state.items, ...(event.detail.items || {}) } }
    localStorage.setItem(storeKey, JSON.stringify(state))
    draw()
  })
  document.addEventListener('sol-profile-sync-request', save)
  const towerPuzzles = [
    { options: ['Follow the strongest light', 'Follow the longest shadow', 'Wait for nightfall'], answer: 0, note: 'Morning light falls upon the sealed mark.' },
    { options: ['The smallest cracked bell', 'The oldest bell on the left', 'Every bell at once'], answer: 1, note: 'The oldest bell answers with a clear note.' },
    { options: ['Follow leaves carried upward', 'Follow the water downhill', 'Cross where the channel is dry'], answer: 0, note: 'Golden leaves mark the safe crossing.' },
    { options: ['Point the lens toward sunrise', 'Point it at the brightest star', 'Close the observatory shutters'], answer: 0, note: 'Sunrise brings the hidden map into view.' },
    { options: ['Pull the lantern free', 'Follow the roots to the warm stone', 'Cut through the pale roots'], answer: 1, note: 'Warm stone opens a stair beneath the roots.' },
    { options: ['Arrange pages by age', 'Arrange pages by color', 'Leave the loose pages scattered'], answer: 0, note: 'The oldest fragment begins the story.' },
    { options: ['Choose the star that moves', 'Follow the unchanging star', 'Walk toward the brightest reflection'], answer: 1, note: 'The steady star shows the true bridge.' },
    { options: ['Turn the plinth in the rain', 'Search beneath the dry stone', 'Follow the falling droplets'], answer: 1, note: 'A seal rests beneath the dry plinth.' },
    { options: ['Repeat the returning chime', 'Silence every chime', 'Answer with the loudest chime'], answer: 0, note: 'The returning note unlocks the final stair.' },
    { options: ['Match the first threshold mark', 'Push before the sun rises', 'Search for a hidden keyhole'], answer: 0, note: 'The first mark opens the Sun Door.' },
    { options: ['Wait for the patrol to pass', 'Ring the signal bell', 'Follow the loudest goblin'], answer: 1, note: 'A silent hand sign bypasses the first watch.' },
    { options: ['Read the middle shield mark', 'Follow the bunk scratches', 'Break the old frame'], answer: 0, note: 'The middle mark shows the underlings’ path.' },
    { options: ['Follow the dry prints', 'Cross the broken rail', 'Follow the muddy prints'], answer: 2, note: 'The muddy prints mark a hidden crossing.' },
    { options: ['Match the missing stitch', 'Burn the banner', 'Follow the green dye'], answer: 0, note: 'The repaired stitch points to the storehouse.' },
    { options: ['Touch the youngest horn', 'Take the champion’s blade', 'Break all three horns'], answer: 0, note: 'The youngest horn opens the warrens.' },
    { options: ['Wait for the kiln to cool', 'Search the firebox', 'Climb the chimney'], answer: 0, note: 'The cold kiln wall hides a stair.' },
    { options: ['Cut every cord', 'Find the double knot', 'Pull the loose cord'], answer: 1, note: 'The double knot marks a stable tunnel.' },
    { options: ['Choose the torn standard', 'Choose the inward banner', 'Choose the tallest banner'], answer: 1, note: 'The inward-facing banner marks the approach.' },
    { options: ['Repeat the returning beat', 'Strike the drum once', 'Silence the drum'], answer: 0, note: 'The returning beat opens the last gate.' },
    { options: ['Follow the crown’s shadow', 'Search beneath the throne', 'Lift the war-chief’s crown'], answer: 0, note: 'The shadow points toward the next ascent.' },
  ]
  document.querySelector('#discover').addEventListener('click', event => {
    event.stopImmediatePropagation()
    const game = window.solInvictus
    const state = game.state
    const floor = state.floor
    const puzzle = towerPuzzles[floor - 1]
    let old = document.querySelector('#si-puzzle')
    if (old) old.remove()
    const box = document.createElement('div')
    box.id = 'si-puzzle'
    box.className = 'feed'
    const question = document.createElement('p')
    question.textContent = 'Study the room, then choose the clue that fits.'
    box.append(question)
    puzzle.options.forEach((choice, index) => {
      const button = document.createElement('button')
      button.className = 'quiet'
      button.type = 'button'
      button.textContent = choice
      button.addEventListener('click', () => {
        if (index !== puzzle.answer) { question.textContent = 'That clue does not fit. Look at the room again and try another.'; return }
        state.studied = floor
        state.log.unshift('Floor ' + floor + ': ' + puzzle.note)
        state.log = state.log.slice(0, 12)
        box.remove()
        game.save()
        game.render()
        game.say('The passage opens. Claim the keepsake when ready.')
      })
      box.append(button)
    })
    document.querySelector('#towerView .objective:not(#si-shared-run)').append(box)
  }, true)
  const shared = document.createElement('section')
  shared.id = 'si-shared-run'
  shared.className = 'objective'
  shared.hidden = true
  shared.innerHTML = '<div class="eyebrow">COOPERATIVE EXPEDITION</div><h2 class="shared-title">Tower party</h2><p class="muted shared-status">Connecting to your group…</p><div class="shared-room"></div>'
  document.querySelector('#towerView').prepend(shared)
  let activeParty = ''
  const sharedBossesRewarded = new Set()
  const sharedChampionsRewarded = new Set()
  let sharedTimer
  const refreshShared = async () => {
    if (!activeParty) return
    try {
      const response = await fetch('/api/game', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'tower-state', id: localStorage.getItem('sol-invictus-online-id'), name: state.name, partyId: activeParty }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      const expedition = result.expedition
      ;(expedition.solved || []).filter(floor => (floor === 5 || floor === 15) && !sharedChampionsRewarded.has(floor)).forEach(floor => { sharedChampionsRewarded.add(floor); document.dispatchEvent(new CustomEvent('sol-tower-wave-cleared', { detail: { floor, shared: true } })) })
      ;(expedition.solved || []).filter(floor => floor % 10 === 0 && !sharedBossesRewarded.has(floor)).forEach(floor => { sharedBossesRewarded.add(floor); document.dispatchEvent(new CustomEvent('sol-expedition-cleared', { detail: { floor, shared: true } })) })
      shared.querySelector('.shared-title').textContent = result.title + ' · ' + result.members + ' wayfarers'
      shared.querySelector('.shared-status').textContent = expedition.note + '  Floor ' + Math.min(20, expedition.floor) + ' of 20.'
      const room = shared.querySelector('.shared-room')
      room.replaceChildren()
      if (expedition.status === 'complete') { const done = document.createElement('p'); done.textContent = 'Your party has cleared both tower sections and opened the final ascent.'; room.append(done);  return }
      const puzzle = towerPuzzles[expedition.floor - 1]
      puzzle.options.forEach((choice, index) => {
        const button = document.createElement('button'); button.className = 'quiet'; button.textContent = choice
        button.addEventListener('click', async () => {
          button.disabled = true
          const answer = await fetch('/api/game', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'tower-answer', id: localStorage.getItem('sol-invictus-online-id'), name: state.name, partyId: activeParty, floor: expedition.floor, choice: index }) })
          const result = await answer.json()
          if (!answer.ok) shared.querySelector('.shared-status').textContent = result.error
          else if (!result.correct) shared.querySelector('.shared-status').textContent = 'That clue is mistaken. Your group can choose again.'
          await refreshShared()
        })
        room.append(button)
      })
    } catch (error) { shared.querySelector('.shared-status').textContent = error.message }
  }
  document.addEventListener('sol-expedition-open', event => {
    activeParty = event.detail.partyId
    sharedBossesRewarded.clear()
    sharedChampionsRewarded.clear()
    document.querySelector('#si-encounter')?.setAttribute('hidden', '')
    document.querySelector('.si-frontier')?.setAttribute('hidden', '')
    shared.hidden = false
    activate('towerView')
    refreshShared()
    window.clearInterval(sharedTimer)
    sharedTimer = window.setInterval(refreshShared, 5000)
  })
  document.querySelector('#si-name-save').addEventListener('click', () => {
    const name = document.querySelector('#si-name').value.trim().slice(0, 24)
    if (!name) return
    state.name = name
    localStorage.setItem('sol-invictus-wayfarer-name', name)
    save()
  })
  draw()
})()
