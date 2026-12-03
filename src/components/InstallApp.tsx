import { useEffect, useState } from 'react'

import { useLanguage } from '../i18n'

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export default function InstallApp() {
  const { t } = useLanguage()
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }
    const onInstalled = () => { setInstalled(true); setPrompt(null) }
    const display = window.matchMedia('(display-mode: standalone)')
    const onDisplay = () => setInstalled(isStandalone())
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    display.addEventListener('change', onDisplay)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      display.removeEventListener('change', onDisplay)
    }
  }, [])

  if (installed) return <span className="bp-install-state">● {t('SITE INSTALLED', 'साइट इंस्टॉल है')}</span>
  if (!prompt) return null

  return (
    <button
      type="button"
      className="bp-footer__install"
      onClick={async () => {
        await prompt.prompt()
        await prompt.userChoice
        setPrompt(null)
      }}
    >
      {t('INSTALL SITE', 'साइट इंस्टॉल करें')}
    </button>
  )
}
