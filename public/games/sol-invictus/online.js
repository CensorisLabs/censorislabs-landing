(() => {
  const hall = document.querySelector('#hall')
  if (!hall) return
  const panel = document.createElement('section')
  panel.className = 'online-hall rule'
  panel.innerHTML = '<div class="eyebrow">THE GATHERING HALL · ONLINE</div><h2>Meet other wayfarers</h2><p class="muted">Use a username and password. No email or Google login is required; Google linking can be added later as an option.</p><form class="local-account"><label class="muted">Username <input name="username" minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" autocomplete="username" required></label><label class="muted">Password <input name="password" type="password" minlength="10" maxlength="128" autocomplete="current-password" required></label><label class="muted account-display-name">Character name <input name="displayName" maxlength="24" autocomplete="nickname" placeholder="Optional on login"></label><div class="account-actions"><button class="action" type="submit" data-account-action="account-login">Log in</button><button class="quiet" type="submit" data-account-action="account-create">Create account</button></div></form><button type="button" class="quiet account-logout" hidden>Log out on this machine</button><p class="online-status muted" role="status">Checking the online hall…</p><div class="online-people players" aria-live="polite"></div><div class="online-chat feed" aria-live="polite"></div><form class="online-send"><label class="muted">Message <input name="message" maxlength="240" placeholder="Leave a short message" required></label><button class="quiet" type="submit">Send</button></form><div class="online-party"><div class="eyebrow">EXPEDITION BOARD</div><form class="party-create"><label class="muted">Group name <input name="title" maxlength="54" placeholder="Tower expedition"></label><label class="muted">Destination <select name="region"><option>Sunward Tower</option><option>Moonveil Forest</option><option>World exploration</option></select></label><button class="action" type="submit">Post a group</button></form><div class="party-list feed" aria-live="polite"></div></div>'
  hall.append(panel)
  const style = document.createElement('style')
  style.textContent = '.online-hall{border-top:1px solid var(--line);padding-top:18px}.online-hall form{display:flex;gap:10px;align-items:end;flex-wrap:wrap}.online-hall label{display:grid;gap:5px;flex:1 1 220px}.online-hall input,.online-hall select{min-height:42px;padding:9px 11px;background:#11120f;border:1px solid var(--line);color:var(--ink);font:inherit}.local-account{max-width:820px}.account-actions{display:flex;gap:8px;flex:1 1 100%}.account-display-name{max-width:350px}.account-logout{margin:5px 0 12px}.online-status{font-size:13px}.online-chat{max-height:190px;overflow:auto}.online-people{margin:12px 0}.online-party{margin-top:24px;padding-top:16px;border-top:1px solid var(--line)}.party-list{max-height:250px;overflow:auto}.party-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px;border-bottom:1px solid var(--line)}.citadel-players{position:absolute;inset:0;pointer-events:none}'
  document.head.append(style)
  const status = panel.querySelector('.online-status')
  const people = panel.querySelector('.online-people')
  const feed = panel.querySelector('.online-chat')
  const partyList = panel.querySelector('.party-list')
  const playerKey = 'sol-invictus-online-id'
  let playerId = localStorage.getItem(playerKey) || ''
  let playerName = localStorage.getItem('sol-invictus-wayfarer-name') || ''
  panel.querySelector('[name=username]').value = localStorage.getItem('sol-invictus-username') || ''
  panel.querySelector('[name=displayName]').value = playerName
  const accountForm=panel.querySelector('.local-account'),logoutButton=panel.querySelector('.account-logout')
  let localOnly=false
  let joined = false
  const request = async (method, data) => {
    const response = await fetch('/api/game', { method, headers: method === 'POST' ? { 'content-type': 'application/json' } : undefined, body: data ? JSON.stringify(data) : undefined })
    let value
    try { value = await response.json() } catch { throw new Error('Online service is unavailable in this local preview') }
    if (!response.ok) { const error=new Error(value.error || 'Online service unavailable');error.status=response.status;throw error }
    return value
  }
  const localAccountKey='sol-invictus-local-account-v1'
  const localPasswordHash=async(password,salt)=>{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new Uint8Array(salt.match(/.{2}/g).map(byte=>parseInt(byte,16))),iterations:160000,hash:'SHA-256'},key,256);return[...new Uint8Array(bits)].map(byte=>byte.toString(16).padStart(2,'0')).join('')}
  const localAccountAuth=async(action,username,password,displayName)=>{let account;try{account=JSON.parse(localStorage.getItem(localAccountKey))}catch{}const normalized=username.toLowerCase();if(action==='account-create'){if(account)throw new Error('A local account already exists on this machine. Log in or use the online account service.');const salt=[...crypto.getRandomValues(new Uint8Array(16))].map(byte=>byte.toString(16).padStart(2,'0')).join('');account={id:'local-'+(crypto.randomUUID?crypto.randomUUID():Date.now().toString(16)),username:normalized,name:displayName||username,salt,passwordHash:await localPasswordHash(password,salt),profile:migrateLocalProfile()};localStorage.setItem(localAccountKey,JSON.stringify(account));return{authenticated:true,id:account.id,name:account.name,profile:account.profile}}if(!account||account.username!==normalized)throw new Error('No local account with that username exists on this machine.');const actual=await localPasswordHash(password,account.salt);if(actual!==account.passwordHash)throw new Error('Username or password is incorrect.');return{authenticated:true,id:account.id,name:account.name,profile:account.profile||null}}
  const renderList = (target, values, format) => {
    target.replaceChildren()
    values.forEach(value => { const row = document.createElement('div'); row.textContent = format(value); target.append(row) })
  }
  const refresh = async () => {
    if(localOnly){status.textContent='● Signed in on this machine · online chat and parties need the online service';return}
    try {
      if (joined) await request('POST', { action: 'ping', id: playerId, name: playerName })
      const result = await request('GET')
      status.textContent = joined ? '● Connected · ' + result.online.length + ' wayfarers in the hall' : 'Online hall is ready. Join to appear in the player list.'
      renderList(people, result.online, person => '✦  ' + person.name + (person.id === playerId ? ' · you' : ''))
      document.dispatchEvent(new CustomEvent('sol-online-presence', { detail: result.online }))
      renderList(feed, result.messages, message => message.name + ': ' + message.message)
      partyList.replaceChildren()
      result.parties.forEach(party => {
        const row = document.createElement('div')
        row.className = 'party-row'
        const detail = document.createElement('span')
        detail.textContent = party.title + ' · ' + party.region + ' · ' + party.members.length + '/' + party.maxMembers + ' · led by ' + party.leaderName
        row.append(detail)
        if (joined) {
          const member = party.members.includes(playerId)
          const run = party.expedition
          if (member) {
            const enter = document.createElement('button')
            enter.type = 'button'
            enter.className = 'action'
            enter.textContent = run && run.status === 'active' ? 'Open floor ' + run.floor : run && run.status === 'complete' ? 'Tower cleared' : party.leaderId === playerId ? 'Start tower' : 'Waiting for leader'
            enter.disabled = (!run && party.leaderId !== playerId) || (run && run.status === 'complete')
            enter.addEventListener('click', async () => {
              try {
                if (!run) await request('POST', { action: 'tower-start', id: playerId, name: playerName, partyId: party.id })
                document.dispatchEvent(new CustomEvent('sol-expedition-open', { detail: { partyId: party.id } }))
              } catch (error) { status.textContent = error.message }
            })
            row.append(enter)
          }
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'quiet'
          button.textContent = member ? 'Leave' : party.members.length >= party.maxMembers ? 'Full' : 'Join'
          button.disabled = !member && party.members.length >= party.maxMembers
          button.addEventListener('click', async () => {
            try { await request('POST', { action: member ? 'party-leave' : 'party-join', id: playerId, name: playerName, partyId: party.id }); await refresh() }
            catch (error) { status.textContent = error.message }
          })
          row.append(button)
        }
        partyList.append(row)
      })
    } catch (error) {
      status.textContent = error.message + '. Progress remains saved on this device.'
    }
  }
  const migrateLocalProfile=()=>{let profile={};let towerRecord={};try{profile=JSON.parse(localStorage.getItem('sol-invictus-character-v1'))||{}}catch{}try{towerRecord=JSON.parse(localStorage.getItem('sol-invictus-record-v1'))||{}}catch{}return{...profile,towerRecord:{...(profile.towerRecord||{}),...towerRecord}}}
  const stampLocalProfile=(profile,savedAt=new Date().toISOString())=>{const next={...profile,savedAt};localStorage.setItem('sol-invictus-character-v1',JSON.stringify(next));return next}
  const useAccount=async(result,offline=false)=>{
    localOnly=offline;joined=true;playerId=result.id;playerName=result.profile?.name||result.name||playerName;localStorage.setItem(playerKey,playerId);localStorage.setItem('sol-invictus-wayfarer-name',playerName);localStorage.setItem('sol-invictus-username',accountForm.querySelector('[name=username]').value.trim().toLowerCase());accountForm.hidden=true;logoutButton.hidden=false
    const localProfile=migrateLocalProfile(),localSavedAt=Date.parse(localProfile.savedAt)||0,remoteSavedAt=Date.parse(result.profile?.savedAt)||0
    const shouldUploadLocal=!offline&&Boolean(result.profile)&&localSavedAt>remoteSavedAt
    const profile=stampLocalProfile(shouldUploadLocal||!result.profile?localProfile:result.profile,shouldUploadLocal?localProfile.savedAt:result.profile?.savedAt||new Date().toISOString())
    playerName=profile.name||playerName;localStorage.setItem('sol-invictus-wayfarer-name',playerName);accountForm.querySelector('[name=displayName]').value=playerName
    if(profile.towerRecord)window.solInvictus?.loadRecord(profile.towerRecord)
    document.dispatchEvent(new CustomEvent('sol-profile-load',{detail:profile}))
    if(offline){const local=JSON.parse(localStorage.getItem(localAccountKey)||'{}');local.profile=profile;localStorage.setItem(localAccountKey,JSON.stringify(local))}
    else if(!result.profile||shouldUploadLocal)try{const saved=await request('POST',{action:'profile-save',id:playerId,name:playerName,profile});if(saved.savedAt)stampLocalProfile({...profile,savedAt:saved.savedAt})}catch(error){status.textContent=(shouldUploadLocal?'Newer local progress is kept on this device and will retry after your next login. ':'Account created, but the old local save could not be copied yet. ')+error.message}
    if(offline){status.textContent='● Local account active on this machine. Your progress stays on this device.';return}
    try{await request('POST',{action:'join',id:playerId,name:playerName});await refresh()}catch(error){status.textContent=error.message}
  }
  panel.querySelector('.local-account').addEventListener('submit', async event => {
    event.preventDefault()
    const form=event.currentTarget,action=event.submitter?.dataset.accountAction||'account-login',username=form.elements.username.value.trim(),password=form.elements.password.value,displayName=form.elements.displayName.value.trim().slice(0,24)
    if(action==='account-create'&&password.length<10){status.textContent='Choose a password with at least 10 characters.';return}
    status.textContent=action==='account-create'?'Creating your game account…':'Logging in…'
    try {
      const result=await request('POST',{action,username,password,displayName});form.elements.password.value='';await useAccount(result);if(!localOnly)status.textContent='● Signed in as '+playerName+'. This browser will remember your session.'
    }
    catch (error) { if(error.status===503||error.status===404||!error.status){try{const result=await localAccountAuth(action,username,password,displayName);form.elements.password.value='';await useAccount(result,true)}catch(localError){status.textContent=localError.message}}else status.textContent=error.message }
  })
  logoutButton.addEventListener('click',async()=>{try{if(!localOnly)await request('POST',{action:'account-logout'});joined=false;localOnly=false;playerId='';localStorage.removeItem(playerKey);accountForm.hidden=false;logoutButton.hidden=true;status.textContent='Logged out on this machine.';partyList.replaceChildren()}catch(error){status.textContent=error.message}})
  const restoreAccount=async()=>{try{const result=await request('POST',{action:'account-session'});if(result.authenticated)await useAccount(result)}catch(error){let local;try{local=JSON.parse(localStorage.getItem(localAccountKey))}catch{}status.textContent=local?'Local account found on this machine. Enter its password to sign in.':'Online account service is unavailable; local gameplay and saves still work.'}}
  panel.querySelector('.online-send').addEventListener('submit', async event => {
    event.preventDefault()
    if (!joined) { status.textContent = 'Log in before sending a message.'; return }
    if(localOnly){status.textContent='Online chat is unavailable for a local-only account.';return}
    const input = event.currentTarget.querySelector('[name=message]')
    const message = input.value.trim()
    if (!message) return
    try { await request('POST', { action: 'chat', id: playerId, name: playerName, message }); input.value = ''; await refresh() }
    catch (error) { status.textContent = error.message }
  })
  panel.querySelector('.party-create').addEventListener('submit', async event => {
    event.preventDefault()
    if (!joined) { status.textContent = 'Log in before posting an expedition.'; return }
    if(localOnly){status.textContent='Online parties need the online account service.';return}
    const form = event.currentTarget
    try {
      await request('POST', { action: 'party-create', id: playerId, name: playerName, title: form.elements.title.value, region: form.elements.region.value })
      form.reset()
      await refresh()
    } catch (error) { status.textContent = error.message }
  })
  let profileTimer
  document.addEventListener('sol-profile-dirty', event => {
    if (!joined) return
    const profile=stampLocalProfile(event.detail||{})
    if (event.detail.name && event.detail.name !== playerName) {
      playerName = event.detail.name
      localStorage.setItem('sol-invictus-wayfarer-name', playerName)
      panel.querySelector('[name=displayName]').value = playerName
    }
    window.clearTimeout(profileTimer)
    if(localOnly){profileTimer=window.setTimeout(()=>{try{const local=JSON.parse(localStorage.getItem(localAccountKey)||'{}');local.profile=profile;localStorage.setItem(localAccountKey,JSON.stringify(local))}catch{}},200);return}
    profileTimer = window.setTimeout(async () => {
      try { const saved=await request('POST', { action: 'profile-save', id: playerId, name: profile.name || playerName, profile });if(saved.savedAt)stampLocalProfile({...profile,savedAt:saved.savedAt}) }
      catch (error) { status.textContent = 'Could not save your online profile. ' + error.message }
    }, 900)
  })
  refresh()
  restoreAccount()
  window.setInterval(refresh, 6_000)
  let lastWorldMove = 0
  let lastWorldScene = localStorage.getItem('sol-invictus-region') || 'citadel'
  document.addEventListener('sol-world-position', event => {
    const sceneChanged=event.detail.scene!==lastWorldScene
    if (!joined || (!sceneChanged && Date.now() - lastWorldMove < 3500)) return
    lastWorldMove = Date.now()
    lastWorldScene = event.detail.scene
    request('POST', { action: 'move', id: playerId, name: playerName, x: event.detail.x, y: event.detail.y, scene: event.detail.scene }).catch(error => { status.textContent = error.message })
  })
})()
