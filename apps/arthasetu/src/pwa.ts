// The offline shell is a progressive enhancement: it only exists on the
// website copy, where the page is served over http(s). The installed Windows
// and Android builds load the same bundle from file:// and keep working
// without it.
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline cache is optional */
    })
  })
}
