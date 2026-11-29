// A small historical aside, hidden behind the Konami code.
//
// Every app carries a few facts from the history of the thing it is about. They
// are deliberately not advertised anywhere in the interface: the code is the
// whole discovery mechanism, and it does nothing else.

const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const STYLE_ID = 'censoris-egg-style'

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return
  const style = document.createElement('style')
  style.id = STYLE_ID
  style.textContent = `
    .censoris-egg{position:fixed;right:18px;bottom:18px;z-index:9999;max-width:min(360px,calc(100vw - 36px));padding:16px 18px;border-radius:14px;border:1px solid rgba(140,120,80,.35);background:#fffdf6;color:#2f3a33;box-shadow:0 18px 48px rgba(20,30,24,.28);font:14px/1.55 "Iowan Old Style","Palatino Linotype",Georgia,serif;animation:censoris-egg-in .28s ease-out}
    .censoris-egg[data-theme="dark"]{background:#1b2320;color:#e8e3d6;border-color:rgba(190,170,120,.35)}
    .censoris-egg small{display:block;font:600 10px/1.4 ui-sans-serif,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#8a7a55;margin-bottom:8px}
    .censoris-egg p{margin:0 0 12px}
    .censoris-egg footer{display:flex;gap:8px;justify-content:flex-end}
    .censoris-egg button{font:600 11px/1 ui-sans-serif,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:8px 11px;border-radius:999px;border:1px solid rgba(140,120,80,.4);background:transparent;color:inherit;cursor:pointer}
    .censoris-egg button:hover{background:rgba(180,150,90,.14)}
    @keyframes censoris-egg-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    @media (prefers-reduced-motion: reduce){.censoris-egg{animation:none}}
  `
  document.head.appendChild(style)
}

const isDarkPage = () => {
  const theme = document.documentElement.dataset.theme || ''
  return theme === 'obsidian' || theme === 'amethyst' || document.documentElement.dataset.mode === 'dark'
}

/**
 * @param {{ facts: Array<{ year: string, text: string }>, appId: string }} options
 * @returns {() => void} a teardown function
 */
export function enableEgg({ facts, appId = 'censoris-tool' }) {
  if (!Array.isArray(facts) || facts.length === 0) return () => {}
  let progress = 0
  let card = null

  const storageKey = `censoris-egg-${appId}`

  function nextFactIndex() {
    let seen = 0
    try { seen = Number(localStorage.getItem(storageKey)) || 0 } catch { /* storage can be full */ }
    const index = ((seen % facts.length) + facts.length) % facts.length
    try { localStorage.setItem(storageKey, String(seen + 1)) } catch { /* storage can be full */ }
    return index
  }

  function close() {
    card?.remove()
    card = null
  }

  function show(index) {
    close()
    injectStyle()
    const fact = facts[index]
    card = document.createElement('aside')
    card.className = 'censoris-egg'
    card.setAttribute('role', 'status')
    card.setAttribute('aria-live', 'polite')
    if (isDarkPage()) card.dataset.theme = 'dark'
    const label = document.createElement('small')
    label.textContent = `From the archive · ${fact.year}`
    const body = document.createElement('p')
    body.textContent = fact.text
    const footer = document.createElement('footer')
    const again = document.createElement('button')
    again.type = 'button'
    again.textContent = facts.length > 1 ? 'Another' : 'Close'
    const dismiss = document.createElement('button')
    dismiss.type = 'button'
    dismiss.textContent = 'Close'
    dismiss.setAttribute('aria-label', 'Close the historical note')
    again.addEventListener('click', () => show(facts.length > 1 ? nextFactIndex() : index))
    dismiss.addEventListener('click', close)
    footer.append(again, dismiss)
    card.append(label, body, footer)
    document.body.appendChild(card)
    dismiss.focus({ preventScroll: true })
  }

  function isTyping(target) {
    if (!target || !(target instanceof HTMLElement)) return false
    const tag = target.tagName
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
  }

  function onKeydown(event) {
    if (isTyping(event.target)) { progress = 0; return }
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (key === SEQUENCE[progress]) {
      progress += 1
      if (progress === SEQUENCE.length) {
        progress = 0
        show(nextFactIndex())
      }
    } else {
      progress = key === SEQUENCE[0] ? 1 : 0
    }
  }

  function onEscape(event) {
    if (event.key === 'Escape' && card) close()
  }

  window.addEventListener('keydown', onKeydown)
  window.addEventListener('keydown', onEscape)
  return () => {
    window.removeEventListener('keydown', onKeydown)
    window.removeEventListener('keydown', onEscape)
    close()
  }
}
