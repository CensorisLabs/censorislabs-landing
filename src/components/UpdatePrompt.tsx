import { useEffect, useState } from 'react'

export default function UpdatePrompt() {
  const [ready, setReady] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    let registration: ServiceWorkerRegistration | undefined
    let alive = true
    const hadController = !!navigator.serviceWorker.controller

    const watch = (reg: ServiceWorkerRegistration) => {
      registration = reg
      if (reg.waiting && navigator.serviceWorker.controller) setReady(true)
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing
        if (!worker) return
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) setReady(true)
        })
      })
    }

    navigator.serviceWorker.getRegistration().then(reg => {
      if (!alive || !reg) return
      watch(reg)
      reg.update().catch(() => {})
    })

    const onController = () => { if (alive && hadController) setReady(true) }
    navigator.serviceWorker.addEventListener('controllerchange', onController)
    const timer = window.setInterval(() => {
      navigator.serviceWorker.getRegistration().then(reg => reg?.update().catch(() => {}))
    }, 30 * 60 * 1000)

    return () => {
      alive = false
      window.clearInterval(timer)
      navigator.serviceWorker.removeEventListener('controllerchange', onController)
    }
  }, [])

  if (!ready || dismissed) return null

  return (
    <div className="bp-update" role="status" aria-live="polite">
      <span>● NEW SITE VERSION READY</span>
      <button type="button" className="bp-btn" onClick={() => { setDismissed(true); window.location.reload() }}>RELOAD</button>
      <button type="button" className="bp-update__close" onClick={() => setDismissed(true)} aria-label="Dismiss update">✕</button>
    </div>
  )
}
