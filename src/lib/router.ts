export const NAVIGATE_EVENT = 'app:navigate'

export type AppLocation = {
  path: string
  search: string
  hash: string
}

function normalize(pathname: string) {
  if (!pathname || pathname === '/index.html') return '/'
  return pathname.replace(/\/+$/, '') || '/'
}

export function readLocation(): AppLocation {
  const rawHash = window.location.hash
  if (rawHash.startsWith('#/')) {
    const legacy = rawHash.slice(1)
    const queryIndex = legacy.indexOf('?')
    return {
      path: normalize(queryIndex === -1 ? legacy : legacy.slice(0, queryIndex)),
      search: queryIndex === -1 ? '' : legacy.slice(queryIndex),
      hash: '',
    }
  }
  return {
    path: normalize(window.location.pathname),
    search: window.location.search,
    hash: rawHash,
  }
}

export function migrateLegacyHash() {
  if (!window.location.hash.startsWith('#/')) return
  const location = readLocation()
  window.history.replaceState(null, '', `${location.path}${location.search}`)
}

export function navigateTo(href: string) {
  const url = new URL(href, window.location.origin)
  if (url.origin !== window.location.origin) {
    window.location.assign(url.href)
    return
  }
  window.history.pushState(null, '', `${normalize(url.pathname)}${url.search}${url.hash}`)
  window.dispatchEvent(new Event(NAVIGATE_EVENT))
}
