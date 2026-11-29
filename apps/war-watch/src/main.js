import '../../shared/base.css'
import { mountApp } from '../../shared/shell.js'
import { APP_VERSION } from './version.js'
import { enableEgg } from '../../shared/egg.js'

mountApp({
  appId: 'war-watch', eyebrow: 'WORLD NEWS · CONFLICT MONITOR', title: 'The world, with sources attached.',
  version: APP_VERSION,
  description: 'A global conflict-news brief from monitored online reporting. Headlines update every two minutes while this app is open, with links to the original publishers.',
  content: `<section class="panel"><div class="section-heading"><div><p class="eyebrow">LIVE MONITOR</p><h2>Conflict and security headlines</h2></div><span class="live-badge">AUTO-REFRESH · 2 MIN</span></div><div class="actions"><button class="btn" id="refresh">Refresh now</button><button class="btn btn--quiet" id="saved-view">Saved</button><input id="filter" type="search" class="feed-input" placeholder="Filter headlines" aria-label="Filter headlines" style="max-width:220px"><select id="topic" class="feed-input" style="max-width:260px"><option value="conflicts">Armed conflicts and ceasefires</option><option value="humanitarian">Conflict and humanitarian response</option><option value="regional">Wars, attacks and military operations</option></select></div><p class="status" id="status" aria-live="polite">Waiting for the first refresh.</p><div id="results" class="news-list" aria-live="polite"><div class="empty">Connecting to global news indexes…</div></div><p class="source-credit">Search index: GDELT DOC 2.0. GDELT monitors online sources worldwide, but no news index includes every outlet or guarantees immediate publication. Headlines and reporting belong to their publishers; check multiple sources for developing events.</p></section>`
})

// A hidden historical note, unlocked by the Konami code.
enableEgg({
  appId: "war-watch",
  facts: [
  { year: "1914", text: "On Christmas Day 1914 soldiers climbed out of their trenches along parts of the Western Front, exchanged cigarettes and buried their dead. The war resumed the next morning." },
  { year: "1864", text: "The first Geneva Convention, signed in 1864, established that wounded soldiers were to be cared for regardless of side — a rule written by witnesses to Solferino." },
  { year: "1920", text: "The League of Nations came into being in January 1920, and the institution that replaced it in 1945 kept much of its paperwork and most of its ambitions." },
]
})

const $ = (id) => document.getElementById(id)
const escape = (value) => String(value || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const queries = {
  conflicts: '(war OR conflict OR ceasefire OR airstrike OR invasion OR "armed forces" OR "military attack")',
  humanitarian: '(conflict OR war) AND (humanitarian OR displacement OR aid OR civilian OR refugee)',
  regional: '(airstrike OR "drone strike" OR artillery OR missile OR invasion OR hostilities OR battlefield)',
}
let timer = null, controller = null, lastKeys = new Set(), isLoading = false, savedView = false, filterText = '', lastArticles = []
const SAVED_KEY = 'censoris-war-saved'
const TOPIC_KEY = 'censoris-war-topic'
const readSaved = () => { try { const value = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); return Array.isArray(value) ? value.filter(entry => entry && typeof entry.title === 'string' && typeof entry.url === 'string' && /^https?:\/\//i.test(entry.url)).slice(0, 100) : [] } catch { return [] } }
let saved = readSaved()
try { const topic = localStorage.getItem(TOPIC_KEY); if (topic && ['conflicts','humanitarian','regional'].includes(topic)) $('topic').value = topic } catch {}
function toggleSaved(item) {
  if (saved.some(entry => entry.url === item.url)) saved = saved.filter(entry => entry.url !== item.url)
  else saved = [{ title: item.title, url: item.url, domain: item.domain, seendate: item.seendate, sourcecountry: item.sourcecountry }, ...saved].slice(0, 100)
  try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)) } catch {}
  if (savedView) renderSaved()
  return saved.some(entry => entry.url === item.url)
}
function renderSaved() {
  savedView = true
  $('saved-view').textContent = 'Show live'
  $('status').textContent = `${saved.length} saved stor${saved.length === 1 ? 'y' : 'ies'} on this device`
  const query = filterText.toLowerCase()
  const visible = saved.filter(item => !query || `${item.title || ''} ${item.domain || ''}`.toLowerCase().includes(query))
  $('results').innerHTML = visible.length ? visible.map(item => `<article class="news-item war-story"><a href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${escape(item.title)} ↗</a><div class="news-meta"><span>${escape(item.domain || 'Original source')}</span><span>${escape(seenDate(item.seendate))}</span><button class="btn btn--quiet" data-unsave="${escape(item.url)}">Remove</button></div></article>`).join('') : `<div class="empty">${query ? 'No saved stories match that filter.' : 'No saved stories yet. Tap ☆ Save on a live headline.'}</div>`
  $('results').querySelectorAll('[data-unsave]').forEach(button => button.addEventListener('click', () => { saved = saved.filter(entry => entry.url !== button.dataset.unsave); try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)) } catch {}; renderSaved() }))
}
function seenDate(value) {
  if (!/^\d{14}$/.test(value || '')) return value || 'Date not provided'
  return new Date(`${value.slice(0,4)}-${value.slice(4,6)}-${value.slice(6,8)}T${value.slice(8,10)}:${value.slice(10,12)}:${value.slice(12,14)}Z`).toLocaleString()
}
function render(articles) {
  lastArticles = articles
  const query = filterText.toLowerCase()
  const visible = articles.filter(item => item.url && /^https?:\/\//i.test(item.url) && (!query || `${item.title || ''} ${item.domain || ''} ${item.sourcecountry || ''}`.toLowerCase().includes(query)))
  const markup = visible.map((item, index) => {
    const title = escape(item.title || 'Open publisher report')
    const domain = escape(item.domain || (() => { try { return new URL(item.url).hostname } catch { return 'Original source' } })())
    const region = escape(item.sourcecountry || 'Worldwide source')
    const date = escape(seenDate(item.seendate))
    const key = item.url
    const fresh = !lastKeys.has(key)
    lastKeys.add(key)
    return `<article class="news-item war-story"><div class="section-heading"><span class="eyebrow">${region}</span>${fresh ? '<span class="pill">NEW</span>' : ''}</div><a href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a><div class="news-meta"><span>${domain}</span><span>${date}</span><button class="btn btn--quiet" data-save="${escape(item.url)}" data-index="${index}">${saved.some(entry => entry.url === item.url) ? '★ Saved' : '☆ Save'}</button></div></article>`
  }).join('')
  $('results').innerHTML = markup || '<div class="empty">No stories matched this filter in the current index window.</div>'
  $('results').querySelectorAll('[data-save]').forEach(button => button.addEventListener('click', () => {
    const item = visible[Number(button.dataset.index)]
    if (!item) return
    button.textContent = toggleSaved(item) ? '★ Saved' : '☆ Save'
  }))
}
async function refresh() {
  if (isLoading || document.hidden || savedView) return
  isLoading = true; controller?.abort(); controller = new AbortController()
  $('status').textContent = 'Checking the global news index…'
  try {
    const params = new URLSearchParams({ query: queries[$('topic').value], mode: 'artlist', format: 'json', maxrecords: '50', timespan: '24h', sort: 'datedesc' })
    const url = `https://api.gdeltproject.org/api/v2/doc/doc?${params}`
    let payload
    if (window.newsBridge?.fetchJson) {
      payload = await window.newsBridge.fetchJson(url)
    } else {
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) throw new Error(`News index returned ${response.status}.`)
      payload = await response.json()
    }
    const articles = payload?.articles || []
    if (savedView) return
    render(articles); $('status').textContent = `${articles.length} stories · last checked ${new Date().toLocaleTimeString()}`
  } catch (error) {
    if (error.name !== 'AbortError') {
      const detail = error instanceof TypeError ? 'Could not reach the news index. A browser build can be blocked by the service’s cross-origin policy, and the index limits how often it can be queried — the desktop and mobile builds fetch it directly. Wait a minute, then refresh.' : error.message || 'Could not reach the news index.'
      const hasStories = Boolean($('results').querySelector('.war-story'))
      $('status').textContent = hasStories ? 'Refresh failed · showing the last loaded headlines.' : 'Refresh failed · check your connection.'
      $('results').title = detail
      if (!hasStories) $('results').innerHTML = `<div class="empty error">${escape(detail)}</div>`
    }
  } finally { isLoading = false }
}
function schedule() { if (timer) clearInterval(timer); timer = setInterval(() => { if (!document.hidden) void refresh() }, 120_000) }
$('refresh').addEventListener('click', refresh)
$('topic').addEventListener('change', () => {
  lastKeys = new Set()
  try { localStorage.setItem(TOPIC_KEY, $('topic').value) } catch {}
  savedView = false; $('saved-view').textContent = 'Saved'; void refresh()
})
$('filter').addEventListener('input', event => { filterText = event.currentTarget.value.trim(); if (savedView) renderSaved(); else render(lastArticles) })
$('saved-view').addEventListener('click', () => { if (savedView) { savedView = false; $('saved-view').textContent = 'Saved'; void refresh() } else renderSaved() })
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh() })
schedule(); void refresh()
