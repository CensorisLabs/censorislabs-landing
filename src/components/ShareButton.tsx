import { useState } from 'react'

import { useLanguage } from '../i18n'

export default function ShareButton({ title, label }: { title: string; label?: string }) {
  const { t } = useLanguage()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  const share = async () => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setState('copied')
      window.setTimeout(() => setState('idle'), 1800)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(url)
        setState('copied')
        window.setTimeout(() => setState('idle'), 1800)
      } catch {
        setState('failed')
      }
    }
  }

  const text = state === 'copied'
    ? t('LINK COPIED', 'लिंक कॉपी हुआ')
    : state === 'failed'
      ? t('COPY FAILED', 'कॉपी नहीं हुई')
      : label ?? t('SHARE', 'साझा करें')

  return <button type="button" className="bp-btn" onClick={share} aria-live="polite">{text}</button>
}
