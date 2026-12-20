import { getCollection, mongoConfigured } from '../server/mongo.mjs'
import { ObjectId } from 'mongodb'
import { allow, clientKey, readJson, send } from '../server/http.mjs'
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const limits = new Map()
const authLimits = new Map()
let indexesPromise
const scrypt = promisify(scryptCallback)
const sessionCookie = 'sol_session'
const cleanText = (value, max) => String(value || '').replace(/[<>\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
const validId = (value) => /^[a-f0-9-]{20,64}$/i.test(String(value || ''))
const towerAnswers = [0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 2, 0, 0, 0, 1, 1, 0, 0]
const usernamePattern=/^[a-zA-Z0-9_]{3,20}$/
const tokenHash=token=>createHash('sha256').update(token).digest('hex')
const readCookie=(req,name)=>String(req.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(name+'='))?.slice(name.length+1)||''
const setSessionCookie=(res,token,req)=>{const secure=req.headers['x-forwarded-proto']==='https'?' Secure':'';res.setHeader('set-cookie',`${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`)}
const clearSessionCookie=(res,req)=>{const secure=req.headers['x-forwarded-proto']==='https'?' Secure':'';res.setHeader('set-cookie',`${sessionCookie}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`)}
const hashPassword=async password=>{const salt=randomBytes(16),derived=await scrypt(password,salt,64,{N:16384,r:8,p:1,maxmem:64*1024*1024});return{salt:salt.toString('hex'),hash:Buffer.from(derived).toString('hex')}}
const verifyPassword=async(password,salt,expected)=>{try{const expectedBuffer=Buffer.from(expected,'hex');const derived=Buffer.from(await scrypt(password,Buffer.from(salt,'hex'),64,{N:16384,r:8,p:1,maxmem:64*1024*1024}));return expectedBuffer.length===derived.length&&timingSafeEqual(expectedBuffer,derived)}catch{return false}}
const issueSession=async(sessions,account,req,res)=>{const token=randomBytes(32).toString('base64url'),expiresAt=new Date(Date.now()+30*24*60*60*1000);await sessions.insertOne({tokenHash:tokenHash(token),accountId:account._id,playerId:account.playerId,createdAt:new Date(),expiresAt});setSessionCookie(res,token,req);return expiresAt}
const findSession=async(req,sessions)=>{const token=readCookie(req,sessionCookie);if(!token)return null;const session=await sessions.findOne({tokenHash:tokenHash(token),expiresAt:{$gt:new Date()}});return session||null}

export default async function handler(req, res) {
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS')
  res.setHeader('access-control-allow-headers', 'content-type')
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end() }
  if (!['GET', 'POST'].includes(req.method)) return send(res, 405, { error: 'Method not allowed' }, { allow: 'GET, POST, OPTIONS' })
  if (!mongoConfigured()) return send(res, 503, { error: 'Online hall is not configured yet' })
  try {
    const players = await getCollection('solInvictusPlayers')
    const chat = await getCollection('solInvictusChat')
    const parties = await getCollection('solInvictusParties')
    const accounts = await getCollection('solInvictusAccounts')
    const sessions = await getCollection('solInvictusSessions')
    if(!indexesPromise)indexesPromise=Promise.all([accounts.createIndex({ usernameNorm: 1 }, { unique: true }), sessions.createIndex({ tokenHash: 1 }, { unique: true }), sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })]).catch(error=>{indexesPromise=null;throw error})
    await indexesPromise
    const now = new Date()
    if (req.method === 'GET') {
      const cutoff = new Date(Date.now() - 90_000)
      const [online, messages, groups] = await Promise.all([
        players.find({ seenAt: { $gte: cutoff } }, { projection: { _id: 0, id: 1, name: 1, x: 1, y: 1, scene: 1 } }).limit(60).toArray(),
        chat.find({}, { projection: { _id: 0, name: 1, message: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(40).toArray(),
        parties.find({ expiresAt: { $gt: now } }, { projection: { _id: 1, title: 1, region: 1, leaderId: 1, leaderName: 1, members: 1, maxMembers: 1 } }).sort({ createdAt: -1 }).limit(30).toArray(),
      ])
      return send(res, 200, { online, messages: messages.reverse(), parties: groups.map(group => ({ ...group, id: group._id.toString(), _id: undefined })), serverTime: now.toISOString() }, { 'cache-control': 'no-store' })
    }
    const body = await readJson(req)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { error: 'A valid request is required' })
    if (['account-create', 'account-login', 'account-session', 'account-logout'].includes(body.action)) {
      const authKey=clientKey(req)+':'+body.action,authLimit=body.action==='account-session'?80:10
      if(!allow(authLimits,authKey,authLimit,15*60_000))return send(res,429,{error:'Too many account attempts. Please wait and try again.'})
      if(body.action==='account-logout'){const token=readCookie(req,sessionCookie);if(token)await sessions.deleteOne({tokenHash:tokenHash(token)});clearSessionCookie(res,req);return send(res,200,{authenticated:false})}
      if(body.action==='account-session'){
        const session=await findSession(req,sessions);if(!session)return send(res,200,{authenticated:false})
        const [account,player]=await Promise.all([accounts.findOne({_id:session.accountId}),players.findOne({id:session.playerId})])
        if(!account||!player){clearSessionCookie(res,req);return send(res,200,{authenticated:false})}
        return send(res,200,{authenticated:true,id:account.playerId,name:account.name,profile:player.profile||null})
      }
      const username=String(body.username||'').trim(),password=String(body.password||'')
      if(!usernamePattern.test(username))return send(res,400,{error:'Use a 3–20 character username with letters, numbers, or underscores.'})
      if(password.length<10||password.length>128)return send(res,400,{error:'Choose a password between 10 and 128 characters.'})
      const usernameNorm=username.toLowerCase()
      let account
      if(body.action==='account-create'){
        const displayName=cleanText(body.displayName,24)||username
        const passwordData=await hashPassword(password)
        account={username,usernameNorm,playerId:randomUUID(),name:displayName,passwordSalt:passwordData.salt,passwordHash:passwordData.hash,googleSub:null,createdAt:now}
        try{const inserted=await accounts.insertOne(account);account._id=inserted.insertedId}
        catch(error){if(error?.code===11000)return send(res,409,{error:'That username is already in use. Choose another.'});throw error}
        await players.updateOne({id:account.playerId},{$set:{id:account.playerId,name:account.name,seenAt:now},$setOnInsert:{x:50,y:67,scene:'citadel'}},{upsert:true})
      }else{
        account=await accounts.findOne({usernameNorm})
        const passwordOk=account?await verifyPassword(password,account.passwordSalt,account.passwordHash):await verifyPassword(password,'00000000000000000000000000000000','00')
        if(!account||!passwordOk)return send(res,401,{error:'Username or password is incorrect.'})
      }
      await issueSession(sessions,account,req,res)
      return send(res,body.action==='account-create'?201:200,{authenticated:true,id:account.playerId,name:account.name,profile:body.action==='account-login'?(await players.findOne({id:account.playerId}))?.profile||null:null})
    }
    if (!allow(limits, clientKey(req), 30, 60_000)) return send(res, 429, { error: 'Please wait a moment before sending again' })
    const session=await findSession(req,sessions)
    if(!session)return send(res,401,{error:'Please log in with your local game account.'})
    const account=await accounts.findOne({_id:session.accountId})
    if(!account||account.playerId!==session.playerId)return send(res,401,{error:'Your session has expired. Log in again.'})
    const id=account.playerId
    const name=cleanText(body.name,24)||account.name||'Wayfarer'
    const player = await players.findOneAndUpdate({ id }, { $set: { id, name, seenAt: now }, $setOnInsert: { x: 50, y: 56, scene: 'citadel' } }, { upsert: true, returnDocument: 'after' })
    if (body.action === 'join') return send(res, 200, { ok: true, id, name, profile: player?.profile || null })
    if (body.action === 'ping') return send(res, 200, { ok: true })
    if (body.action === 'profile-save') {
      const source = body.profile && typeof body.profile === 'object' ? body.profile : {}
      const itemNames = ['Moonleaf', 'Sun shard', 'Old thread', 'Dawn tonic', 'Wayfarer mantle', 'Sunrise emote', 'Ashen Vow', 'Sun-Eater Gold', 'Moonveil Lacquer']
      const inventory = Object.fromEntries(itemNames.map(item => [item, Math.max(0, Math.min(999, Math.floor(Number(source.items?.[item]) || 0)))]))
      const gearNames = new Set(['Pattern-Welded Longsword', 'Northwatch Bearded Axe', 'Frostline Spear', 'Lion Standard Lance', 'Marcher Poleaxe', 'Riverbank Dao', 'Bronze-Hilt Ge', 'Oath-Ring Roundshield', 'Ringsworn Byrnie', 'Sasanian Sunblade', 'Chevron Scale Guard', 'Silver Scale Hauberk', 'Cloister Arming Sword', 'Dawn Herald Heater', 'Marcher Plate Coat', 'Moonlit Jian', 'Cloud-Rattan Tengpai', 'River-Lamellar Coat'])
      const grades = new Set(['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'])
      const armory = Array.isArray(source.armory) ? source.armory.slice(0, 200).flatMap(item => {
        if (!item || !gearNames.has(item.name) || !grades.has(item.grade) || !['weapon', 'shield', 'armor'].includes(item.slot)) return []
        return [{ id: cleanText(item.id, 80), name: item.name, family: cleanText(item.family, 24), slot: item.slot, kind: cleanText(item.kind, 16), atk: Math.max(0, Math.min(10, Number(item.atk) || 0)), def: Math.max(0, Math.min(10, Number(item.def) || 0)), attack: Math.max(0, Math.min(60, Number(item.attack) || 0)), defense: Math.max(0, Math.min(60, Number(item.defense) || 0)), note: cleanText(item.note, 160), grade: item.grade, obtainedFloor: Math.max(1, Math.min(100, Math.floor(Number(item.obtainedFloor) || 1))) }]
      }) : []
      const gearIds = new Set(armory.map(item => item.id))
      const equipped = source.equipped && typeof source.equipped === 'object' ? Object.fromEntries(['weapon', 'shield', 'armor'].map(slot => [slot, gearIds.has(String(source.equipped[slot])) && armory.some(item => item.id === String(source.equipped[slot]) && item.slot === slot) ? String(source.equipped[slot]) : ''])) : { weapon: '', shield: '', armor: '' }
      const abilityNames = new Set(['Sunstep', 'Guard Counter', 'Dawn Cleave', 'Iron Resolve', 'Spear Dance'])
      const abilities = Array.isArray(source.abilities) ? [...new Set(source.abilities.filter(value => abilityNames.has(value)))].slice(0, 5) : ['Sunstep']
      const profile = {
        name,
        level: Math.max(1, Math.min(100, Math.floor(Number(source.level) || 1))),
        items: inventory,
        armory,
        equipped,
        abilities,
        openedChests: Array.isArray(source.openedChests) ? [...new Set(source.openedChests.map(value => Math.floor(Number(value) || 0)).filter(value => value > 0 && value <= 100))].slice(0, 20) : [],
        chests: Array.isArray(source.chests) ? source.chests.slice(0, 20).flatMap(chest => { const floor = Math.max(1, Math.min(100, Math.floor(Number(chest?.floor) || 0))); return floor ? [{ floor, opened: Boolean(chest.opened), itemId: cleanText(chest.itemId, 80) }] : [] }) : [],
        encounters: source.encounters && typeof source.encounters === 'object' ? Object.fromEntries(Object.entries(source.encounters).slice(0, 100).flatMap(([key, value]) => { const floor = Math.floor(Number(key)); if (floor < 1 || floor > 100 || !value || typeof value !== 'object') return []; return [[floor, { index: Math.max(0, Math.min(20, Math.floor(Number(value.index) || 0))), hp: Math.max(0, Math.min(1000, Math.floor(Number(value.hp) || 0))), playerHp: Math.max(0, Math.min(100, Math.floor(Number(value.playerHp) || 0))), guarded: Boolean(value.guarded), clear: Boolean(value.clear), counterReady: Boolean(value.counterReady), hps: Array.isArray(value.hps) ? value.hps.slice(0, 20).map(hp => Math.max(0, Math.min(1000, Math.floor(Number(hp) || 0)))) : undefined, defeated: Array.isArray(value.defeated) ? value.defeated.slice(0, 20).map(Boolean) : undefined }]] })) : {},
        towerXp: Math.max(0, Math.min(1_000_000, Math.floor(Number(source.towerXp) || 0))),
        towerRecord: source.towerRecord && typeof source.towerRecord === 'object' ? { floor: Math.max(1, Math.min(20, Math.floor(Number(source.towerRecord.floor) || 1))), done: Array.isArray(source.towerRecord.done) ? [...new Set(source.towerRecord.done.map(value => Math.floor(Number(value) || 0)).filter(value => value >= 1 && value <= 20))].slice(0, 20) : [], seals: Math.max(0, Math.min(9999, Math.floor(Number(source.towerRecord.seals) || 0))), shards: Math.max(0, Math.min(999999, Math.floor(Number(source.towerRecord.shards) || 0))), studied: Math.max(0, Math.min(20, Math.floor(Number(source.towerRecord.studied) || 0))), log: Array.isArray(source.towerRecord.log) ? source.towerRecord.log.map(value => cleanText(value, 160)).filter(Boolean).slice(0, 30) : [] } : { floor: 1, done: [], seals: 0, shards: 0, studied: 0, log: [] },
        quests: Array.isArray(source.quests) ? source.quests.map(value => cleanText(value, 54)).filter(Boolean).slice(0, 40) : [],
        activeQuests: source.activeQuests && typeof source.activeQuests === 'object' ? Object.fromEntries(Object.entries(source.activeQuests).slice(0, 20).map(([key, value]) => [cleanText(key, 54), Math.max(0, Math.min(99, Math.floor(Number(value) || 0)))])) : {},
        forestHarvests: Array.isArray(source.forestHarvests) ? source.forestHarvests.map(value => cleanText(value, 20)).filter(value => ['north', 'falls', 'tree'].includes(value)) : [],
        equippedLook: ['Wayfarer clothes', 'Wayfarer mantle', 'Sunrise emote', 'Ashen Vow', 'Sun-Eater Gold', 'Moonveil Lacquer'].includes(source.equippedLook) ? source.equippedLook : 'Wayfarer clothes',
        durability: Math.max(0, Math.min(100, Math.floor(Number(source.durability) || 0))),
        lastDailyReward: /^\d{4}-\d{2}-\d{2}$/.test(String(source.lastDailyReward || '')) ? source.lastDailyReward : '',
        catQuestStarted: Boolean(source.catQuestStarted),
        catQuestClaimed: Boolean(source.catQuestClaimed),
        savedAt: now,
      }
      await players.updateOne({ id }, { $set: { profile } })
      await accounts.updateOne({ _id: account._id }, { $set: { name: profile.name } })
      return send(res, 200, { ok: true, savedAt: now.toISOString() })
    }
    if (body.action === 'move') {
      const x = Math.max(5, Math.min(95, Number(body.x)))
      const y = Math.max(8, Math.min(88, Number(body.y)))
      if (!Number.isFinite(x) || !Number.isFinite(y)) return send(res, 400, { error: 'Choose a valid place in the hall' })
      const scene = ['citadel', 'forest', 'tower'].includes(body.scene) ? body.scene : 'citadel'
      await players.updateOne({ id }, { $set: { x, y, scene, seenAt: now, name } })
      return send(res, 200, { ok: true, x, y })
    }
    if (body.action === 'party-create') {
      const title = cleanText(body.title, 54) || 'Tower expedition'
      const region = ['Sunward Tower', 'Moonveil Forest', 'World exploration'].includes(body.region) ? body.region : 'Sunward Tower'
      const existing = await parties.findOne({ members: id, expiresAt: { $gt: now } })
      if (existing) return send(res, 409, { error: 'Leave your current party before creating another' })
      const group = { title, region, leaderId: id, leaderName: name, members: [id], maxMembers: Math.max(2, Math.min(4, Number(body.maxMembers) || 4)), expedition: null, createdAt: now, expiresAt: new Date(Date.now() + 6 * 60 * 60 * 1000) }
      const result = await parties.insertOne(group)
      return send(res, 201, { ok: true, partyId: result.insertedId.toString() })
    }
    if (body.action === 'party-join' || body.action === 'party-leave') {
      if (!ObjectId.isValid(String(body.partyId || ''))) return send(res, 400, { error: 'Choose a valid expedition group' })
      const partyId = new ObjectId(String(body.partyId))
      if (body.action === 'party-join') {
        const result = await parties.updateOne({ _id: partyId, expiresAt: { $gt: now }, $expr: { $lt: [{ $size: '$members' }, '$maxMembers'] } }, { $addToSet: { members: id } })
        if (!result.modifiedCount) return send(res, 409, { error: 'That group is full or has ended' })
        await parties.deleteMany({ members: id, _id: { $ne: partyId } })
        return send(res, 200, { ok: true })
      }
      const group = await parties.findOne({ _id: partyId })
      if (!group || !group.members.includes(id)) return send(res, 200, { ok: true })
      const members = group.members.filter(member => member !== id)
      if (!members.length) await parties.deleteOne({ _id: partyId })
      else await parties.updateOne({ _id: partyId }, { $set: { members, ...(group.leaderId === id ? { leaderId: members[0] } : {}) } })
      return send(res, 200, { ok: true })
    }
    if (['tower-start', 'tower-state', 'tower-answer'].includes(body.action)) {
      if (!ObjectId.isValid(String(body.partyId || ''))) return send(res, 400, { error: 'Choose a valid expedition group' })
      const partyId = new ObjectId(String(body.partyId))
      const group = await parties.findOne({ _id: partyId, members: id, expiresAt: { $gt: now } })
      if (!group) return send(res, 404, { error: 'You are not in this expedition group' })
      if (body.action === 'tower-start') {
        if (group.leaderId !== id) return send(res, 403, { error: 'Only the group leader can begin the tower run' })
        if (!group.expedition || group.expedition.status === 'complete') {
          await parties.updateOne({ _id: partyId }, { $set: { expedition: { status: 'active', floor: 1, solved: [], note: 'The expedition group has entered the tower.', updatedAt: now } } })
        }
        return send(res, 200, { ok: true })
      }
      if (!group.expedition) return send(res, 409, { error: 'The group leader has not started the tower run' })
      if (body.action === 'tower-state') return send(res, 200, { expedition: group.expedition, title: group.title, members: group.members.length })
      if (group.expedition.status === 'complete') return send(res, 200, { ok: true, expedition: group.expedition })
      const floor = Number(body.floor)
      const choice = Number(body.choice)
      if (floor !== group.expedition.floor || !Number.isInteger(choice) || choice < 0 || choice > 2) return send(res, 409, { error: 'The group has moved to another room. Refresh the expedition.' })
      if (choice !== towerAnswers[floor - 1]) {
        await parties.updateOne({ _id: partyId, 'expedition.floor': floor }, { $set: { 'expedition.note': name + ' found that clue does not fit. The group can try another.', 'expedition.updatedAt': now } })
        return send(res, 200, { ok: true, correct: false })
      }
      const nextFloor = floor + 1
      const update = await parties.updateOne({ _id: partyId, 'expedition.floor': floor, 'expedition.solved': { $ne: floor } }, {
        $addToSet: { 'expedition.solved': floor },
        $set: { 'expedition.floor': nextFloor, 'expedition.status': floor === 20 ? 'complete' : 'active', 'expedition.note': name + ' solved floor ' + floor + '. The group advances together.', 'expedition.updatedAt': now },
      })
      if (!update.modifiedCount) return send(res, 409, { error: 'A party member already solved this room. Refresh the expedition.' })
      await players.updateMany({ id: { $in: group.members } }, { $inc: { 'profile.level': 1, 'profile.items.Sun shard': 3 } })
      return send(res, 200, { ok: true, correct: true })
    }
    if (body.action !== 'chat') return send(res, 400, { error: 'Unknown action' })
    const message = cleanText(body.message, 240)
    if (message.length < 1) return send(res, 400, { error: 'Write a message first' })
    await chat.insertOne({ id, name, message, createdAt: now })
    return send(res, 201, { ok: true })
  } catch (error) {
    const status = error?.code === 'unconfigured' ? 503 : 500
    return send(res, status, { error: status === 503 ? 'Online hall is not configured yet' : 'The online hall is temporarily unavailable' })
  }
}
