import { useSyncExternalStore } from 'react'

export type Lang = 'en' | 'hi'

const listeners = new Set<() => void>()
let current: Lang = (() => {
  if (typeof localStorage === 'undefined') return 'en'
  return localStorage.getItem('censorislabs-language') === 'hi' ? 'hi' : 'en'
})()

if (typeof document !== 'undefined') document.documentElement.lang = current

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setLanguage(next: Lang) {
  current = next
  localStorage.setItem('censorislabs-language', next)
  document.documentElement.lang = next
  listeners.forEach(listener => listener())
}

export function useLanguage() {
  const lang = useSyncExternalStore(subscribe, () => current, () => 'en' as Lang)
  const t = (english: string, hindi?: string) => (lang === 'hi' && hindi ? hindi : english)
  return { lang, setLanguage, t }
}
