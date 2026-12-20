(() => {
  const profileKey = 'sol-invictus-character-v1'
  const read = () => { try { return JSON.parse(localStorage.getItem(profileKey)) || {} } catch { return {} } }
  const data = read()
  data.armory ||= []
  data.equipped ||= { weapon: '', shield: '', armor: '' }
  data.abilities ||= ['Sunstep']
  data.openedChests ||= []
  data.encounters ||= {}
  data.forestHarvests ||= []
  const save = () => {
    const latest = read()
    const next = { ...latest, ...data, items: { ...(latest.items || {}), ...(data.items || {}) } }
    localStorage.setItem(profileKey, JSON.stringify(next))
    Object.assign(data, next)
    document.dispatchEvent(new CustomEvent('sol-profile-dirty', { detail: next }))
    document.dispatchEvent(new CustomEvent('sol-profile-load', { detail: next }))
  }
  const catalog = [
    { name: 'Pattern-Welded Longsword', family: 'Varangian', slot: 'weapon', kind: 'sword', atk: 4, def: 0, note: 'A broad, balanced blade with a patterned steel core.' },
    { name: 'Northwatch Bearded Axe', family: 'Varangian', slot: 'weapon', kind: 'axe', atk: 5, def: 0, note: 'A compact bearded axe with a carved ash haft.' },
    { name: 'Frostline Spear', family: 'Varangian', slot: 'weapon', kind: 'spear', atk: 4, def: 1, note: 'A long ash spear balanced for keeping enemies at reach.' },
    { name: 'Oath-Ring Roundshield', family: 'Varangian', slot: 'shield', kind: 'round', atk: 0, def: 5, note: 'A timber roundshield with an iron boss and painted rim.' },
    { name: 'Ringsworn Byrnie', family: 'Varangian', slot: 'armor', kind: 'mail', atk: 0, def: 7, note: 'Interlinked rings over a padded wool coat.' },
    { name: 'Sasanian Sunblade', family: 'Sasanian', slot: 'weapon', kind: 'sword', atk: 5, def: 0, note: 'A narrow cavalry blade with a gold-bound scabbard.' },
    { name: 'Lion Standard Lance', family: 'Sasanian', slot: 'weapon', kind: 'spear', atk: 6, def: 0, note: 'A cavalry lance crowned with an original lion pennon.' },
    { name: 'Chevron Scale Guard', family: 'Sasanian', slot: 'shield', kind: 'kite', atk: 0, def: 6, note: 'A tall wicker-and-hide guard with a notched crown.' },
    { name: 'Silver Scale Hauberk', family: 'Sasanian', slot: 'armor', kind: 'scale', atk: 0, def: 8, note: 'Small overlapping scales catch the tower light.' },
    { name: 'Cloister Arming Sword', family: 'French', slot: 'weapon', kind: 'sword', atk: 5, def: 0, note: 'A one-handed steel sword built for a steady guard.' },
    { name: 'Marcher Poleaxe', family: 'French', slot: 'weapon', kind: 'poleaxe', atk: 6, def: 0, note: 'A hafted weapon with a hammer poll and narrow steel point.' },
    { name: 'Dawn Herald Heater', family: 'French', slot: 'shield', kind: 'heater', atk: 0, def: 6, note: 'A compact heraldic shield edged in brass.' },
    { name: 'Marcher Plate Coat', family: 'French', slot: 'armor', kind: 'plate', atk: 0, def: 9, note: 'Riveted plates worn over a mail foundation.' },
    { name: 'Moonlit Jian', family: 'Chinese', slot: 'weapon', kind: 'jian', atk: 4, def: 1, note: 'A straight double-edged blade with a quiet point.' },
    { name: 'Riverbank Dao', family: 'Chinese', slot: 'weapon', kind: 'dao', atk: 5, def: 0, note: 'A single-edged saber with a curved cutting profile.' },
    { name: 'Bronze-Hilt Ge', family: 'Chinese', slot: 'weapon', kind: 'ge', atk: 6, def: 0, note: 'A pole-mounted dagger-axe inspired by early Chinese forms.' },
    { name: 'Cloud-Rattan Tengpai', family: 'Chinese', slot: 'shield', kind: 'round', atk: 0, def: 5, note: 'A light woven shield with a lacquered dark face.' },
    { name: 'River-Lamellar Coat', family: 'Chinese', slot: 'armor', kind: 'lamellar', atk: 0, def: 8, note: 'Laced plates form a flexible coat for long marches.' },
  ]
  const grades = [
    { name: 'Common', chance: 48, value: 1 }, { name: 'Uncommon', chance: 27, value: 2 },
    { name: 'Rare', chance: 15, value: 3 }, { name: 'Epic', chance: 7, value: 4 },
    { name: 'Legendary', chance: 2.5, value: 5 }, { name: 'Mythic', chance: 0.5, value: 6 },
  ]
  const gradeRoll = () => { let n = Math.random() * 100; for (const grade of grades) { n -= grade.chance; if (n <= 0) return grade } return grades[0] }
  const svg = (kind, grade = 'Common') => {
    const color = ({ Common:'#b5aa91', Uncommon:'#7fc49a', Rare:'#75a9e8', Epic:'#bf8fe8', Legendary:'#e5bd62', Mythic:'#ef8294' })[grade] || '#b5aa91'
    const paths = {
      sword:'<path d="M45 14 54 8 48 55 38 76 42 52Z"/><path d="m35 53 15 6M43 63l6 3M40 69l8 3"/>',
      jian:'<path d="m44 12 5-5 2 49-6 22-5-21Z"/><path d="m36 55 19 2M43 66l7 2"/>',
      round:'<path d="M50 12C24 12 16 28 20 49c3 17 18 26 30 29 12-3 27-12 30-29 4-21-4-37-30-37Z"/><circle cx="50" cy="46" r="8" fill="#191812"/>',
      kite:'<path d="M20 17Q50 7 80 17l-3 36-27 28-27-28Z"/><path d="M50 15v58M26 32h48" fill="none" stroke="#191812" stroke-width="3"/>',
      heater:'<path d="M22 16Q50 22 78 16l-3 31Q68 68 50 81 32 68 25 47Z"/><path d="M50 22v51M28 39h44" fill="none" stroke="#191812" stroke-width="3"/>',
      mail:'<path d="m34 16 16 6 16-6 11 10-7 15-3 34H33l-3-34-7-15Z"/><path d="M34 29h32M34 39h32M35 49h30M36 59h28" fill="none" stroke="#191812" stroke-width="2"/>',
      scale:'<path d="m34 14 16 7 16-7 12 11-7 16-2 34H31l-2-34-7-16Z"/><path d="M34 27q8 8 16 0 8 8 16 0M32 39q9 9 18 0 9 9 18 0M32 52q9 9 18 0 9 9 18 0" fill="none" stroke="#191812" stroke-width="3"/>',
      plate:'<path d="m32 13 18 7 18-7 13 12-8 18-2 33H29l-2-33-8-18Z"/><path d="M50 21v53M32 34h36M30 47h40" fill="none" stroke="#191812" stroke-width="3"/>',
      lamellar:'<path d="m32 14 18 7 18-7 13 12-8 17-2 33H29l-2-33-8-17Z"/><path d="M32 29h36M30 38h40M30 47h40M31 56h38M32 65h36" fill="none" stroke="#191812" stroke-width="3"/>',
      axe:'<path d="M47 20h7v60h-7Z"/><path d="M48 24 30 14 18 24l12 16 18-8Z"/>',
      poleaxe:'<path d="M47 18h7v63h-7Z"/><path d="M48 24 28 14 16 24l12 16 20-7Z"/><path d="M54 23 68 13l10 5-8 7Z"/>',
      spear:'<path d="M47 23h6v59h-6Z"/><path d="M50 5 38 29l12-5 12 5Z"/>',
      dao:'<path d="M45 70 51 18q2-8 11-10-3 11-5 17L51 76Z"/><path d="m37 67 16 4M43 73l10 2"/>',
      ge:'<path d="M47 30h6v52h-6Z"/><path d="M50 8 39 27 52 24 65 31 61 41 51 35 42 38Z"/>'
    }
    return '<svg viewBox="0 0 100 90" role="img" aria-label="'+kind+' equipment silhouette" style="color:'+color+'"><g fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="3">'+(paths[kind]||paths.plate)+'</g></svg>'
  }
  const style = document.createElement('style')
  style.textContent = '.si-armory{margin-top:26px;padding-top:18px;border-top:1px solid var(--line)}.si-gear-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}.si-gear-card{display:grid;grid-template-columns:42px 1fr;align-items:center;gap:8px;text-align:left;padding:9px;background:#171812;border:1px solid var(--line);color:var(--ink);min-height:76px}.si-gear-card svg{width:40px;height:38px}.si-gear-card b,.si-gear-card small{display:block}.si-gear-card b{font:12px Georgia,serif;color:var(--gold)}.si-gear-card small{color:var(--muted);font:9px ui-monospace,monospace}.si-gear-card.selected{border-color:var(--gold);background:#29251b}.si-preview{display:grid;grid-template-columns:100px 1fr;align-items:center;gap:15px;margin:14px 0;padding:14px;border:1px solid #62553a;background:#211f18}.si-preview svg{width:90px;height:85px}.si-preview-title{font:19px Georgia,serif;color:var(--gold)}.si-grade{font:10px ui-monospace,monospace;letter-spacing:.12em}.grade-Common{color:#b5aa91}.grade-Uncommon{color:#7fc49a}.grade-Rare{color:#75a9e8}.grade-Epic{color:#bf8fe8}.grade-Legendary{color:#e5bd62}.grade-Mythic{color:#ef8294}.si-encounter{margin:20px 0;padding:18px;border:1px solid #65583a;background:linear-gradient(125deg,#211f18,#151710)}.si-mobs{display:flex;gap:8px;flex-wrap:wrap}.si-mob{min-width:120px;padding:10px;border:1px solid var(--line);background:#11120f}.si-mob b,.si-mob small{display:block}.si-mob small{color:var(--muted)}.si-bars{height:8px;margin:7px 0;background:#342820}.si-bars i{display:block;height:100%;background:#b55242}.si-combat-controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.si-combat-controls button{padding:8px 12px;background:#312919;border:1px solid #786643;color:#f2dcae}.si-boss{border-color:#9b604c}.si-chest{padding:14px;margin-top:12px;border:1px solid #b49252;background:#262217}.si-chest button{padding:8px 12px;background:#42361e;border:1px solid #bc9952;color:#ffe0a3}.si-loot-modal{position:fixed;z-index:20;inset:0;display:grid;place-items:center;padding:18px;background:#080908d9;backdrop-filter:blur(5px)}.si-loot-card{position:relative;width:min(520px,100%);padding:28px;border:1px solid #c5a45d;background:radial-gradient(ellipse at 50% 0,#3c3320,#161713 70%);box-shadow:0 20px 80px #000}.si-loot-close{position:absolute;right:12px;top:8px;background:transparent;border:0;color:#eee8d8;font-size:24px}.si-loot-card h2{text-align:center;color:#e5c17e}.si-loot-art{display:grid;place-items:center;min-height:150px}.si-loot-art svg{width:150px;height:145px;filter:drop-shadow(0 0 22px #d9b86766)}.si-loot-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}@media(max-width:600px){.si-preview{grid-template-columns:72px 1fr}.si-preview svg{width:68px}}'
  document.head.append(style)
  const character = document.querySelector('#character')
  if (character) {
    const armory = document.createElement('section')
    armory.className = 'si-armory'
    armory.innerHTML = '<div class="eyebrow">WAYFARER ARMORY · HISTORICAL FORMS, ORIGINAL GAME DESIGNS</div><h2>Equipment</h2><p class="muted">Equip a weapon, shield, and armor set. Higher grades improve combat stats; appearance remains collectible.</p><div class="si-preview" aria-live="polite"><div class="si-preview-art"></div><div><div class="si-grade">SELECT A DESIGN</div><div class="si-preview-title">Tower armory</div><p class="muted si-preview-note">Choose a silhouette below to inspect its design and stats.</p><div class="si-preview-action"></div></div></div><div class="si-gear-grid"></div><div class="rule"><div class="eyebrow">EQUIPPED LOADOUT</div><div class="feed si-loadout"></div><p class="tag si-combat-rating"></p></div><div class="rule"><div class="eyebrow">TOWER ABILITIES</div><div class="feed si-abilities"></div></div><div class="rule"><div class="eyebrow">BOSS CHESTS</div><div class="feed si-chests"><div>Defeat a section boss every tenth floor to earn a randomized chest.</div></div></div>'
    character.append(armory)
  }
  const encounter = document.createElement('section')
  encounter.className = 'si-encounter'
  encounter.id = 'si-encounter'
  encounter.innerHTML = '<div class="eyebrow si-encounter-kicker">TOWER THREAT</div><h2 class="si-encounter-title">The stair is quiet</h2><p class="muted si-encounter-copy">Choose a floor to inspect its guardians.</p><div class="si-mobs"></div><div class="si-combat-controls"></div><p class="tag si-encounter-status" role="status"></p>'
  document.querySelector('#towerView .objective:not(#si-shared-run)')?.after(encounter)
  const monsters = [
    null,
    { foes:['Ash Wisp'], boss:'', type:'wisp' },
    { foes:['Ash Wisp','Ash Wisp'], type:'wisp' },
    { foes:['Mourning Hound','Mourning Hound','Ash Wisp'], type:'hound' },
    { foes:['Mourning Hound','Ash Wisp','Ash Wisp'], type:'hound' },
    { foes:['Cinder Warden'], boss:'MINI-BOSS', type:'warden' },
    { foes:['Cinder Wisp','Mourning Hound'], type:'hound' },
    { foes:['Cinder Wisp','Cinder Wisp','Mourning Hound'], type:'wisp' },
    { foes:['Tower Stalker','Cinder Wisp','Cinder Wisp'], type:'stalker' },
    { foes:['Tower Stalker','Mourning Hound','Mourning Hound'], type:'stalker' },
    { foes:['The Sun-Eater'], boss:'SECTION I BOSS', type:'boss' },
    { foes:['Goblin Scout'], type:'goblin' },
    { foes:['Goblin Scout','Goblin Scout'], type:'goblin' },
    { foes:['Goblin Scout','Goblin Scout','Goblin Scout'], type:'goblin' },
    { foes:['Goblin Underling','Goblin Scout','Goblin Scout'], type:'goblin' },
    { foes:['Goblin Underchief'], boss:'MINI-BOSS', type:'underchief' },
    { foes:['Goblin Underling','Goblin Scout'], type:'goblin' },
    { foes:['Goblin Underling','Goblin Underling','Goblin Scout'], type:'underling' },
    { foes:['Goblin Banner Guard','Goblin Scout','Goblin Scout'], type:'underling' },
    { foes:['Goblin Banner Guard','Goblin Underling','Goblin Underling'], type:'underling' },
    { foes:['Goblin War Chief','Goblin Underling','Goblin Underling'], boss:'SECTION II BOSS', type:'goblin-boss' },
  ]
  const enemyHp = (name, floor) => name === 'The Sun-Eater' ? 135 : name === 'Goblin War Chief' ? 165 : name === 'Cinder Warden' || name === 'Goblin Underchief' ? 82 : name === 'Tower Stalker' || name === 'Goblin Banner Guard' ? 42 : name === 'Mourning Hound' || name === 'Goblin Underling' ? 34 : 25 + Math.floor(floor / 4) * 3
  const getStats = () => {
    const owned = data.armory
    const get = slot => owned.find(item => item.id === data.equipped[slot])
    const weapon = get('weapon'), shield = get('shield'), armor = get('armor')
    return { weapon, shield, armor, attack: 10 + (weapon?.attack || 0), defense: (shield?.defense || 0) + (armor?.defense || 0) }
  }
  const nameGroup = (item) => item.grade + ' ' + item.name
  const renderArmory = () => {
    const grid = character?.querySelector('.si-gear-grid')
    if (!grid) return
    grid.replaceChildren()
    catalog.forEach(item => {
      const card = document.createElement('button'); card.className = 'si-gear-card'; card.type='button'
      card.innerHTML = svg(item.kind) + '<span><b>'+item.name+'</b><small>'+item.family+' · '+item.slot.toUpperCase()+'</small></span>'
      card.addEventListener('click', () => preview(item))
      grid.append(card)
    })
    const loadout = character.querySelector('.si-loadout'); loadout.replaceChildren()
    const stats = getStats()
    for (const slot of ['weapon','shield','armor']) { const equipped = stats[slot]; const row=document.createElement('div'); row.textContent=slot.toUpperCase()+': '+(equipped ? nameGroup(equipped) : 'Unarmed / no gear'); loadout.append(row) }
    character.querySelector('.si-combat-rating').textContent='ATTACK '+stats.attack+' · DEFENCE '+stats.defense+' · '+data.armory.length+' COLLECTED PIECES'
    const abilities = character.querySelector('.si-abilities'); abilities.replaceChildren()
    ;['Sunstep','Guard Counter','Dawn Cleave','Iron Resolve','Spear Dance'].forEach((ability, index) => { const row=document.createElement('div'); row.textContent=(data.abilities.includes(ability)?'✦ ':'◇ ')+ability+(data.abilities.includes(ability)?' · unlocked':` · ${index===0?'starting skill':'tower boss reward'}`); abilities.append(row) })
    const chests = character.querySelector('.si-chests'); chests.replaceChildren()
    const unopened = (data.chests || []).filter(chest => !chest.opened)
    if (!unopened.length) { const row=document.createElement('div');row.textContent='No unopened boss chests. The next cache waits at floor '+(data.openedChests.includes(10)?20:10)+'.';chests.append(row) }
    unopened.forEach(chest => { const row=document.createElement('div');row.className='si-chest';row.innerHTML='<b>Floor '+chest.floor+' · Sunbound cache</b><p>Guaranteed graded weapon, shield, or armor. Bonus roll: ability (23%), named skin (15%), or shards. Grades: Common 48% · Uncommon 27% · Rare 15% · Epic 7% · Legendary 2.5% · Mythic 0.5%.</p><button type="button" data-open-chest="'+chest.floor+'">Open chest</button>';chests.append(row) })
    chests.querySelectorAll('[data-open-chest]').forEach(button => button.addEventListener('click', () => openChest(Number(button.dataset.openChest))))
    const selected = grid.querySelector('.selected'); if (selected) selected.classList.remove('selected')
  }
  let selectedPreview
  const preview = item => {
    selectedPreview = item
    const card = [...character.querySelectorAll('.si-gear-card')].find(button => button.textContent.includes(item.name))
    character.querySelectorAll('.si-gear-card').forEach(button=>button.classList.toggle('selected',button===card))
    const art=character.querySelector('.si-preview-art'), title=character.querySelector('.si-preview-title'), grade=character.querySelector('.si-grade'), note=character.querySelector('.si-preview-note'), action=character.querySelector('.si-preview-action')
    art.innerHTML=svg(item.kind,item.grade); title.textContent=item.name; grade.textContent=(item.grade?item.grade.toUpperCase()+' · ':'')+item.family.toUpperCase()+' · '+item.slot.toUpperCase(); grade.className='si-grade'+(item.grade?' grade-'+item.grade:'')
    note.textContent=item.note+'  '+(item.grade?'Loot stats: '+(item.slot==='weapon'?item.attack+' attack':item.defense+' defense')+'.':'Base: '+(item.slot==='weapon'?item.atk+' attack':item.def+' defense')+'. Earn graded versions from boss chests.')
    const owned=data.armory.filter(piece=>piece.name===item.name)
    action.replaceChildren()
    if (owned.length) owned.forEach(piece=>{const b=document.createElement('button');b.className='quiet';b.type='button';b.textContent='Equip '+nameGroup(piece);b.onclick=()=>{data.equipped[piece.slot]=piece.id;save();document.dispatchEvent(new CustomEvent('sol-equipment-changed',{detail:{equipped:{...data.equipped},armory:data.armory,equippedLook:data.equippedLook}}));renderArmory();preview(item)};action.append(b)})
    else {const label=document.createElement('small');label.className='muted';label.textContent='Preview only · win this design from a boss chest.';action.append(label)}
  }
  const awardChest = floor => {
    if (data.openedChests.includes(floor)) return
    data.openedChests.push(floor)
    const base = catalog[Math.floor(Math.random()*catalog.length)]
    const grade = gradeRoll()
    const item = { ...base, id:'si-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7), grade:grade.name, attack:base.atk*grade.value, defense:base.def*grade.value, obtainedFloor:floor }
    data.armory.push(item)
    data.items ||= {}
    data.items['Sun shard']=(data.items['Sun shard']||0)+30
    const bonus = Math.random()
    let extra = '30 sun shards'
    if (bonus < .23) { const abilities=['Guard Counter','Dawn Cleave','Iron Resolve','Spear Dance']; const ability=abilities[Math.floor(Math.random()*abilities.length)]; if (!data.abilities.includes(ability)) { data.abilities.push(ability); extra='Ability learned: '+ability } }
    else if (bonus < .38) { const skin=['Ashen Vow','Sun-Eater Gold','Moonveil Lacquer'][Math.floor(Math.random()*3)]; data.items[skin]=(data.items[skin]||0)+1; extra='Cosmetic skin: '+skin }
    data.chests=(data.chests||[]).map(chest=>chest.floor===floor?{...chest,opened:true,itemId:item.id}:chest)
    save(); renderArmory(); preview(item);document.body.classList.add('loot-open');document.dispatchEvent(new CustomEvent('sol-world-chest-opening',{detail:{floor}}));setTimeout(()=>{document.dispatchEvent(new CustomEvent('sol-world-chest-opened',{detail:{floor}}));showLootReveal(item,extra)},620)
    const row=document.createElement('p');row.textContent='Floor '+floor+' chest: '+nameGroup(item)+' · '+extra+'.';document.querySelector('#towerLog')?.prepend(row)
    encounter.querySelector('.si-encounter-status').textContent='Boss cache opened: '+nameGroup(item)+' · '+extra+'.'
  }
  const showLootReveal = (item,extra) => {
    document.querySelector('.si-loot-modal')?.remove()
    const modal=document.createElement('div');modal.className='si-loot-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','Boss chest reward')
    modal.innerHTML='<article class="si-loot-card"><button class="si-loot-close" aria-label="Close reward">×</button><div class="eyebrow" style="text-align:center">BOSS CHEST · ITEM FOUND</div><div class="si-loot-art">'+svg(item.kind,item.grade)+'</div><div class="si-grade grade-'+item.grade+'" style="text-align:center">'+item.grade.toUpperCase()+' · '+item.family.toUpperCase()+'</div><h2>'+item.name+'</h2><p class="muted" style="text-align:center">'+item.note+' · '+(item.slot==='weapon'?item.attack+' attack':item.defense+' defense')+'</p><p class="tag" style="text-align:center">'+extra+'</p><div class="si-loot-actions"><button class="action si-loot-equip">Equip reward</button><button class="quiet si-loot-continue">Keep and continue</button></div></article>'
    document.body.classList.add('loot-open');document.body.append(modal)
    const close=()=>{modal.remove();document.body.classList.remove('loot-open');removeEventListener('keydown',onEscape)};modal.querySelector('.si-loot-close').onclick=close;modal.querySelector('.si-loot-continue').onclick=close;modal.addEventListener('click',event=>{if(event.target===modal)close()});modal.querySelector('.si-loot-equip').onclick=()=>{data.equipped[item.slot]=item.id;save();document.dispatchEvent(new CustomEvent('sol-equipment-changed',{detail:{equipped:{...data.equipped},armory:data.armory,equippedLook:data.equippedLook}}));close()}
    const onEscape=event=>{if(event.key==='Escape'&&modal.isConnected){event.preventDefault();close()}};addEventListener('keydown',onEscape)
  }
  const openChest = floor => awardChest(floor)
  const publishWorldFloor = floor => {
    const current=monsters[floor], record=data.encounters[floor]
    if(!current||!record)return
    const foes=current.foes.map((name,index)=>({name,index,active:index===record.index,hp:index===record.index?record.hp:enemyHp(name,floor),defeated:index<record.index})).filter(foe=>!foe.defeated)
    document.dispatchEvent(new CustomEvent('sol-world-floor-state',{detail:{floor,section:floor<=10?'Ashen Beasts':'Goblin Warrens',boss:current.boss?current.foes[0]:'',foes,cleared:record.clear,chestRequired:floor%10===0,chestOpened:data.openedChests.includes(floor)}}))
  }
  const publishCombatState=(record,current,floor)=>{const enemy=record.clear?'':current.foes[record.index],maximum=enemy?enemyHp(enemy,floor):0;document.dispatchEvent(new CustomEvent('sol-world-combat-state',{detail:{floor,health:record.playerHp??100,stamina:Math.floor(record.stamina??100),enemy,enemyHealth:enemy?record.hp:0,enemyMax:maximum,cleared:record.clear}}))}
  const renderEncounter = floor => {
    const state = window.solInvictus?.state
    if (!state || !Number.isFinite(floor)) return
    const current = monsters[floor]
    if (!current) return
    const record = data.encounters[floor] || { index:0, hp:enemyHp(current.foes[0],floor), playerHp:100, stamina:100, guarded:false, clear:false, abilityCooldowns:{}, nextEnemyAttack:Date.now()+1600 }
    if (state.done.includes(floor)) record.clear=true
    data.encounters[floor]=record
    const title = encounter.querySelector('.si-encounter-title'), kicker=encounter.querySelector('.si-encounter-kicker'), copy=encounter.querySelector('.si-encounter-copy'), mobs=encounter.querySelector('.si-mobs'), controls=encounter.querySelector('.si-combat-controls'), status=encounter.querySelector('.si-encounter-status')
    const elite=current.boss
    kicker.textContent=(floor<=10?'SECTION I · THE ASHEN BEASTS':'SECTION II · GOBLIN WARRENS')+' · FLOOR '+floor+' / 20'+(elite?' · '+elite:'')
    encounter.classList.toggle('si-boss',!!elite)
    if (record.clear) { title.textContent=elite?'Guardian defeated':'Floor guardians defeated'; copy.textContent=elite?'The guardian falls. Open its chest, then step through the green ascent plate.':'The path is clear. Step onto the green plate to continue; room clues are optional.'; mobs.replaceChildren(); controls.replaceChildren(); status.textContent=elite?'Walk to the chest and press E.':'The green ascent plate is now active.'; publishWorldFloor(floor);publishCombatState(record,current,floor); return }
    title.textContent=elite ? current.foes[record.index] : 'Guardian '+(record.index+1)+' of '+current.foes.length+' · '+current.foes[record.index]
    copy.textContent='Defeat every guardian to open the floor puzzle. A guarded stance reduces the next hit.'
    mobs.replaceChildren()
    const hpMax=enemyHp(current.foes[record.index],floor), mob=document.createElement('div');mob.className='si-mob';mob.innerHTML='<b>'+current.foes[record.index]+'</b><small>'+(elite||'Tower creature')+'</small><div class="si-bars"><i style="width:'+Math.max(0,record.hp/hpMax*100)+'%"></i></div><small>'+Math.max(0,record.hp)+' / '+hpMax+' vitality</small>';mobs.append(mob)
    controls.replaceChildren()
    const attack=document.createElement('button');attack.textContent='Strike';const guard=document.createElement('button');guard.textContent='Guard';const ability=document.createElement('select');ability.setAttribute('aria-label','Choose a tower ability');data.abilities.forEach(name=>{const option=document.createElement('option');option.value=name;option.textContent=name;ability.append(option)});const skill=document.createElement('button');skill.textContent='Use ability';
    attack.onclick=()=>combatHit(record,current,floor,'Strike')
    guard.onclick=()=>{record.guarded=true;status.textContent='Guard set. The next hit is reduced.';saveEncounterState()}
    skill.onclick=()=>useAbility(ability.value,record,current,floor)
    controls.append(attack,guard,ability,skill);status.textContent='Wayfarer vitality '+record.playerHp+' / 100 · strike power '+getStats().attack+'.';
    status.textContent='Vitality '+record.playerHp+' / 100 · stamina '+Math.floor(record.stamina)+' / 100 · attack '+getStats().attack+'.'
    saveEncounterState();publishWorldFloor(floor);publishCombatState(record,current,floor)
  }
  const saveEncounterState=()=>{const latest=read();for (const key of ['encounters','armory','equipped','abilities','openedChests','chests','towerXp','items']) if (data[key] !== undefined) latest[key]=data[key];localStorage.setItem(profileKey,JSON.stringify(latest));document.dispatchEvent(new CustomEvent('sol-profile-dirty',{detail:latest}))}
  const regenerateStamina=record=>{const now=Date.now(),then=record.lastStaminaAt||now;record.stamina=Math.min(100,(record.stamina??100)+(now-then)*.018);record.lastStaminaAt=now}
  const useAbility=(ability,record,current,floor)=>{
    const now=Date.now();record.abilityCooldowns||={};regenerateStamina(record)
    const cooldown=record.abilityCooldowns[ability]||0
    if(cooldown>now){statusMessage(ability+' is recovering.');return}
    const cost=ability==='Sunstep'?18:ability==='Guard Counter'?22:ability==='Iron Resolve'?28:34
    if(record.stamina<cost){statusMessage('Catch your breath. Stamina is regenerating.');return}
    record.stamina-=cost;record.lastStaminaAt=now;record.abilityCooldowns[ability]=now+(ability==='Sunstep'?4200:ability==='Guard Counter'?6500:ability==='Iron Resolve'?12000:9000)
    if(ability==='Sunstep'){record.dodgeUntil=now+850;statusMessage('Sunstep: evade the next attack.');saveEncounterState();return}
    if(ability==='Guard Counter'){record.counterReady=true;record.guardUntil=now+1100;statusMessage('Guard Counter ready: block the strike and answer with a stronger hit.');saveEncounterState();return}
    if(ability==='Iron Resolve'){record.playerHp=Math.min(100,record.playerHp+30);statusMessage('Iron Resolve restores 30 vitality.');saveEncounterState();renderEncounter(floor);return}
    combatHit(record,current,floor,ability)
  }
  const combatHit=(record,current,floor,ability='Strike')=>{
    const now=Date.now();regenerateStamina(record)
    if(now-(record.lastPlayerAttack||0)<420){return}
    const cost=ability==='Strike'?12:ability==='Dawn Cleave'?34:ability==='Spear Dance'?32:0
    if(record.stamina<cost){statusMessage('Catch your breath. Stamina is regenerating.');return}
    record.lastPlayerAttack=now;record.lastStaminaAt=now;record.stamina-=cost
    const enemy=current.foes[record.index],stats=getStats(),multiplier=ability==='Dawn Cleave'?1.8:ability==='Spear Dance'?1.55:record.counterReady?1.45:1,power=Math.min(48,Math.round(stats.attack*multiplier));record.counterReady=false
    const oldIndex=record.index;record.hp=Math.max(0,record.hp-power)
    document.dispatchEvent(new CustomEvent('sol-world-player-attack',{detail:{power,ability}}))
    if(record.hp<=0){record.index++;if(record.index>=current.foes.length){record.clear=true;data.encounters[floor]=record;data.towerXp=(data.towerXp||0)+floor*12;data.level=Math.max(data.level||1,1+Math.floor(data.towerXp/120));data.items||={};data.items['Sun shard']=(data.items['Sun shard']||0)+floor*2;document.dispatchEvent(new CustomEvent('sol-tower-wave-cleared',{detail:{floor}}));if(floor%10===0){data.chests||=[];if(!data.openedChests.includes(floor)&&!data.chests.some(chest=>chest.floor===floor))data.chests.push({floor,opened:false})}document.dispatchEvent(new CustomEvent('sol-tower-floor-unlocked',{detail:{floor}}))}else{record.hp=enemyHp(current.foes[record.index],floor);record.nextEnemyAttack=now+1100}}
    data.encounters[floor]=record;saveEncounterState();document.dispatchEvent(new CustomEvent('sol-profile-dirty',{detail:read()}));renderEncounter(floor)
    if(record.index!==oldIndex||record.clear){document.dispatchEvent(new CustomEvent('sol-world-enemy-defeated',{detail:{index:oldIndex}}));publishWorldFloor(floor)}
  }
  const currentEncounter=()=>{const floor=window.solInvictus?.state.floor||1,current=monsters[floor],record=data.encounters[floor];return current&&record&&!record.clear?{floor,current,record}:null}
  document.addEventListener('sol-world-attack',()=>{const encounter=currentEncounter();if(encounter)combatHit(encounter.record,encounter.current,encounter.floor,'Strike')})
  document.addEventListener('sol-world-guard',()=>{const active=currentEncounter();if(!active)return;const {floor,current,record}=active;regenerateStamina(record);if(record.stamina<16){statusMessage('Not enough stamina to guard.');return}record.stamina-=16;record.lastStaminaAt=Date.now();record.guardUntil=Date.now()+1200;statusMessage('Guard raised · reduced damage for 1.2 seconds.');saveEncounterState();publishCombatState(record,current,floor)})
  document.addEventListener('sol-world-dodge',()=>{const active=currentEncounter();if(!active)return;const {floor,current,record}=active;regenerateStamina(record);if(record.stamina<24){statusMessage('Not enough stamina to dodge.');return}record.stamina-=24;record.lastStaminaAt=Date.now();record.dodgeUntil=Date.now()+650;statusMessage('Dodge · brief invulnerability.');saveEncounterState();publishCombatState(record,current,floor)})
  document.addEventListener('sol-world-ability',()=>{const encounter=currentEncounter();if(!encounter)return;const ability=data.abilities[Math.max(0,(data.abilityIndex||0)%data.abilities.length)]||'Sunstep';data.abilityIndex=(data.abilityIndex||0)+1;const label=document.querySelector('[data-combat=ability] span');if(label)label.textContent=ability;useAbility(ability,encounter.record,encounter.current,encounter.floor)})
  document.addEventListener('sol-world-chest-interact',()=>{const floor=window.solInvictus?.state.floor||1,record=data.encounters[floor];if(floor%10!==0||!record?.clear){statusMessage('The boss has not fallen yet.');return}if(!data.openedChests.includes(floor))openChest(floor)})
  document.addEventListener('sol-world-floor-advance',event=>{const floor=Number(event.detail?.floor),game=window.solInvictus,record=data.encounters[floor];if(!game||floor!==game.state.floor||!record?.clear)return;if(floor%10===0&&!data.openedChests.includes(floor)){statusMessage('Open the boss chest before stepping through.');return}const tower=game.state;if(!tower.done.includes(floor)){tower.done.push(floor);tower.seals++;tower.shards+=12;tower.log.unshift('Floor '+floor+' cleared. +1 sun seal, +12 sun shards.');tower.log=tower.log.slice(0,30)}if(floor>=20){game.save();document.dispatchEvent(new CustomEvent('sol-world-chapter-complete'));document.dispatchEvent(new CustomEvent('sol-travel-region',{detail:'citadel'}));return}tower.floor=floor+1;tower.studied=0;game.save();renderEncounter(tower.floor);document.dispatchEvent(new CustomEvent('sol-world-floor-advance-complete',{detail:{floor:tower.floor}}))})
  document.addEventListener('sol-world-scene-ready',()=>setTimeout(()=>renderEncounter(window.solInvictus?.state.floor||1),0))
  document.addEventListener('sol-tower-enter',()=>setTimeout(()=>renderEncounter(window.solInvictus?.state.floor||1),0))
  document.addEventListener('sol-world-chest-interact',()=>statusMessage('Opening the boss cache…'))
  document.addEventListener('sol-daily-reward-request',()=>{const today=new Date().toISOString().slice(0,10);if(data.lastDailyReward===today){document.dispatchEvent(new CustomEvent('sol-daily-reward-result',{detail:{title:'Daily provision',message:'Already claimed today. Come back whenever you like; there is no streak to lose.'}}));return}data.lastDailyReward=today;data.items||={};data.items['Sun shard']=(data.items['Sun shard']||0)+20;data.towerXp=(data.towerXp||0)+25;data.level=Math.max(data.level||1,1+Math.floor(data.towerXp/120));save();document.dispatchEvent(new CustomEvent('sol-daily-reward-result',{detail:{title:'Daily provision · claimed',message:'+20 sun shards · +25 tower experience. Missed days never remove rewards.'}}))})
  document.addEventListener('sol-cat-found',()=>{if(!data.catQuestStarted||data.catQuestClaimed){document.dispatchEvent(new CustomEvent('sol-cat-found-result',{detail:{title:'Pip the cat',message:'Speak with Mara, the Cat Keeper, to start her search.'}}));return}data.catQuestClaimed=true;data.quests.push('Pip’s Lost Bell');data.items||={};data.items['Sun shard']=(data.items['Sun shard']||0)+45;data.towerXp=(data.towerXp||0)+30;save();document.dispatchEvent(new CustomEvent('sol-cat-returned'));document.dispatchEvent(new CustomEvent('sol-cat-found-result',{detail:{title:'Pip is home',message:'Mara gives you 45 sun shards and 30 tower experience.'}}))})
  document.addEventListener('sol-cat-quest-started',()=>{if(!data.catQuestClaimed)data.catQuestStarted=true;save()})
  let lastCombatTick=Date.now(),telegraphShown=false
  setInterval(()=>{const now=Date.now(),dt=Math.min(.5,(now-lastCombatTick)/1000);lastCombatTick=now;const active=currentEncounter();if(!active||localStorage.getItem('sol-invictus-region')!=='tower')return;const {floor,current,record}=active;record.stamina=Math.min(100,(record.stamina??100)+dt*18);publishCombatState(record,current,floor);if(!record.nextEnemyAttack)record.nextEnemyAttack=now+1250;const remaining=record.nextEnemyAttack-now;if(remaining<650&&!telegraphShown){telegraphShown=true;document.dispatchEvent(new CustomEvent('sol-world-enemy-telegraph',{detail:{floor,name:current.foes[record.index]}}))}if(remaining<=0){telegraphShown=false;const enemy=current.foes[record.index],boss=/Sun-Eater|War Chief|Warden|Underchief/.test(enemy),baseDamage=Math.min(36,8+floor*.45+(boss?10:0)),stats=getStats();let damage=Math.max(2,Math.round(baseDamage*100/(100+stats.defense*1.25)));if((record.dodgeUntil||0)>now)damage=0;else if((record.guardUntil||0)>now)damage=Math.max(1,Math.round(damage*.32));record.playerHp=Math.max(0,(record.playerHp??100)-damage);record.nextEnemyAttack=now+(boss?1700:2300-Math.min(650,floor*25));document.dispatchEvent(new CustomEvent('sol-world-enemy-hit',{detail:{damage,health:record.playerHp,boss,name:enemy}}));if(record.playerHp<=0){record.playerHp=100;record.stamina=100;record.index=0;record.hp=enemyHp(current.foes[0],floor);record.clear=false;record.nextEnemyAttack=now+2600;statusMessage('You fell. The floor checkpoint restores you; this encounter restarts.');publishWorldFloor(floor)}else statusMessage((boss?'Boss strike':'Enemy strike')+' · '+damage+' damage. Vitality '+record.playerHp+'/100.');saveEncounterState();publishCombatState(record,current,floor)}},250)
  const statusMessage=text=>{encounter.querySelector('.si-encounter-status').textContent=text}
  document.addEventListener('sol-tower-wave-cleared',event=>{const floor=Number(event.detail?.floor);const ability=floor===5?'Guard Counter':floor===15?'Dawn Cleave':'';if(ability&&!data.abilities.includes(ability)){data.abilities.push(ability);save();renderArmory()}})
  document.addEventListener('sol-expedition-cleared',event=>{
    setTimeout(()=>renderEncounter(window.solInvictus?.state.floor||1),0)
    const floor=Number(event.detail?.floor)
    if(floor%10===0&&!data.openedChests.includes(floor)){data.chests||=[];if(!data.chests.some(chest=>chest.floor===floor))data.chests.push({floor,opened:false});save();renderArmory()}
  })
  document.addEventListener('sol-tower-floor-unlocked',event=>{const floor=Number(event.detail?.floor);if(floor%10===0){data.chests||=[];if(!data.chests.some(chest=>chest.floor===floor)&&!data.openedChests.includes(floor))data.chests.push({floor,opened:false});save();renderArmory()}})
  document.addEventListener('sol-tower-record',event=>{const record=event.detail;if(!record)return;const latest=read();latest.towerRecord=record;localStorage.setItem(profileKey,JSON.stringify(latest));document.dispatchEvent(new CustomEvent('sol-profile-dirty',{detail:latest}))})
  document.addEventListener('sol-profile-load',event=>{if(!event.detail)return;const incoming=event.detail;if(incoming.items)data.items={...(data.items||{}),...incoming.items};for(const key of ['armory','equipped','abilities','openedChests','chests','encounters','towerXp','towerRecord','lastDailyReward','catQuestStarted','catQuestClaimed','durability'])if(incoming[key]!==undefined)data[key]=incoming[key];renderArmory();setTimeout(()=>renderEncounter(window.solInvictus?.state.floor||1),0)})
  document.addEventListener('sol-profile-dirty',event=>{if(!event.detail)return;const incoming=event.detail;if(incoming.items)data.items={...(data.items||{}),...incoming.items};for(const key of ['armory','equipped','abilities','openedChests','chests','encounters','towerXp','towerRecord','lastDailyReward','catQuestStarted','catQuestClaimed','durability'])if(incoming[key]!==undefined)data[key]=incoming[key]})
  document.addEventListener('click',event=>{if(event.target.closest('#claim')&&localStorage.getItem('sol-invictus-region')==='tower'){event.preventDefault();event.stopImmediatePropagation();statusMessage('Leave the room through the glowing green ascent plate.');return}if(event.target.closest('#discover')){const floor=window.solInvictus?.state.floor||1;const record=data.encounters[floor];if(record&&!record.clear&&!window.solInvictus.state.done.includes(floor)){event.preventDefault();event.stopImmediatePropagation();document.dispatchEvent(new CustomEvent('sol-tower-combat-needed',{detail:{floor}}));statusMessage('Defeat the floor guardians before studying the seal.')}}},true)
  const nextSection=document.createElement('section');nextSection.className='si-encounter si-frontier';nextSection.innerHTML='<div class="eyebrow">MONTHLY TOWER FRONTIER · SECTION II</div><h2>Goblin Warrens</h2><p class="muted">The Sun-Eater closes the Ashen Beast chapter. Goblin scouts gather in pairs, shield-bearing underlings protect the warrens, an Underchief guards floor 15, and the Goblin War Chief waits at floor 20.</p>';encounter.after(nextSection)
  document.querySelector('#floors')?.addEventListener('click',()=>setTimeout(()=>renderEncounter(window.solInvictus?.state.floor||1),0))
  document.addEventListener('sol-tower-floor',event=>renderEncounter(Number(event.detail?.floor)))
  renderArmory()
  setTimeout(()=>renderEncounter(window.solInvictus?.state.floor||1),0)
})()
